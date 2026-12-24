import { z } from "zod";
import { quickstartState } from "@/server/quickstart";
import { db, must } from "@/server/supabase";
import { ok, readJson, route, E, countryOf } from "@/server/http";
import { adminUsernames, requireUser } from "@/server/auth";
import { getBalances, hasActivePlan, plusMembers } from "@/server/credits";
import { rateLimit } from "@/server/ratelimit";
import { validTz } from "@/lib/dates";
import { latestWeight, logWeight } from "@/server/weight";
import { homeRegion } from "@/lib/region";
import { aiProviderName } from "@/server/ai/person";
import { ALLERGENS, EQUIPMENT, JOINTS, LEVELS, cleanDislikes } from "@/lib/ai-prefs";

export const GET = route(async (req) => {
  const a = await requireUser(req);
  // Remember the visit (and which notifications led to it) at most every 10 minutes per person, and keep the country current: one RPC.
  const cc = countryOf(req);
  const seen = a.profile.last_seen_at ? Date.parse(a.profile.last_seen_at) : 0;
  if (Date.now() - seen > 10 * 60_000 || (cc && cc !== a.profile.country)) {
    try { must(await db().rpc("hl_mark_seen", { p_user: a.username, p_country: cc })); } catch { /* statistics only */ }
  }
  const balances = a.profile.kyc_verified ? await getBalances(a.username) : null;
  const { pi_uid: _uid, token_version: _tv, deleted_at: _d, created_at: _c, country: _cc, last_seen_at: _ls, ...profile } = a.profile;
  void _uid; void _tv; void _d; void _c; void _cc; void _ls;
  const lw = await latestWeight(a.username);
  // The Plus look (colour, avatar icon) and the member-since date exist only while Plus is active.
  const plusOn = !!balances?.planActive;
  const since = plusOn ? (await plusMembers([a.username]).catch(() => new Map<string, string>())).get(a.username) ?? null : null;
  return ok({ profile: { ...profile, accent: plusOn ? profile.accent ?? null : null, avatar: plusOn ? profile.avatar ?? null : null, plus_since: since, home_region: homeRegion({ menu_region: profile.menu_region, country: cc ?? a.profile.country, timezone: a.profile.timezone }), weight_kg: lw ? lw.kg : profile.weight_kg, weight_date: lw?.date ?? null }, balances, aiProvider: aiProviderName(), isAdmin: adminUsernames().includes(a.username.toLowerCase()) });
});

const Patch = z.object({
  age: z.number().int().min(5).max(120).nullable().optional(),
  sex: z.enum(["male", "female"]).nullable().optional(),
  weight_kg: z.number().min(20).max(400).nullable().optional(),
  height_cm: z.number().min(80).max(250).nullable().optional(),
  goal: z.enum(["lose", "gain", "maintain"]).nullable().optional(),
  activity: z.enum(["low", "medium", "high"]).nullable().optional(),
  conditions: z.array(z.enum(["diabetes", "hypertension", "pregnancy"])).max(3).optional(),
  allergies: z.array(z.enum(ALLERGENS)).max(6).optional(),
  dislikes: z.string().max(200).nullable().optional(),
  equipment: z.array(z.enum(EQUIPMENT)).max(4).optional(),
  fitness_level: z.enum(LEVELS).nullable().optional(),
  avoid_joints: z.array(z.enum(JOINTS)).max(4).optional(),
  household: z.number().int().min(1).max(8).nullable().optional(),
  plan_premium: z.boolean().optional(),
  menu_region: z.enum(["egypt", "east_asia", "usa", "india", "sea"]).nullable().optional(),
  language: z.enum(["ar", "en", "zh"]).optional(),
  /** The app guessed the language from the device; it does not count as the person's own choice. */
  language_auto: z.boolean().optional(),
  timezone: z.string().max(60).optional(),
  leaderboard_visible: z.boolean().optional(),
  notify_pi: z.boolean().optional(),
  notify_news: z.boolean().optional(),
  notify_events: z.boolean().optional(),
  plan_autolog: z.boolean().optional(),
  reminder_hour: z.number().int().min(0).max(23).optional(),
  accept_disclaimer: z.boolean().optional(),
  ai_consent: z.boolean().optional(),
  ai_share_health: z.boolean().optional(),
  accent: z.enum(["blue", "purple", "rose"]).nullable().optional(),
  avatar: z.enum(["leaf", "heart", "bolt", "flame", "star", "trophy", "dumbbell", "carrot"]).nullable().optional(),
});

export const PATCH = route(async (req) => {
  const a = await requireUser(req);
  const parsed = Patch.safeParse(await readJson(req));
  if (!parsed.success) throw E.bad("بيانات الملف الصحي غير صالحة.", "Invalid profile data.");
  const { accept_disclaimer, ai_consent, language_auto, ...fields } = parsed.data;
  // Colour and avatar icon are Healthy Plus perks (clearing them is always allowed).
  if ((fields.accent || fields.avatar) && !(await hasActivePlan(a.username))) throw E.needPlan();
  // A weight typed in the profile is a dated log entry like any other (one source of truth); it is not written to the profile directly.
  const newWeight = fields.weight_kg;
  delete (fields as { weight_kg?: unknown }).weight_kg;
  if (fields.dislikes !== undefined) fields.dislikes = cleanDislikes(fields.dislikes) || null;
  const update: Record<string, unknown> = { ...fields, updated_at: new Date().toISOString() };
  if (fields.reminder_hour !== undefined) update.reminder_set_at = new Date().toISOString(); // an explicit choice counts for the quick start
  if (fields.language !== undefined && !language_auto) update.language_set_at = new Date().toISOString();
  const merged = { ...a.profile, ...fields };
  if (fields.timezone !== undefined && fields.timezone !== a.profile.timezone) {
    const last = a.profile.timezone_changed_at ? new Date(a.profile.timezone_changed_at).getTime() : 0;
    if (Date.now() - last < 7 * 86400_000) throw E.bad("يمكن تغيير المنطقة الزمنية مرة كل أسبوع.", "The time zone can be changed once a week.");
    update.timezone = validTz(fields.timezone);
    update.timezone_changed_at = new Date().toISOString();
  }
  if (ai_consent !== undefined) {
    update.ai_consent_at = ai_consent ? a.profile.ai_consent_at ?? new Date().toISOString() : null;
    if (!ai_consent) update.ai_share_health = false; // withdrawing turns everything off
  }
  if (accept_disclaimer) {
    if (!merged.age || !merged.goal) throw E.bad("العمر والهدف مطلوبان قبل الموافقة.", "Age and goal are required before accepting.");
    update.disclaimer_accepted_at = a.profile.disclaimer_accepted_at ?? new Date().toISOString();
  }
  must(await db().from("hl_profiles").update(update).eq("username", a.username));
  if (typeof newWeight === "number" && Number(a.profile.weight_kg) !== newWeight) await logWeight(a, newWeight);
  // Credit finished quick-start steps before answering, so the app's balance is already right when it refreshes.
  await quickstartState(a.username).catch(() => undefined);
  return ok({ ok: true });
});

/**
 * Delete account: erases health data, content and activity. Payment and credit-ledger rows are kept
 * (financial record) but are detached from any personal data. All issued sessions stop working.
 */
export const DELETE = route(async (req) => {
  const a = await requireUser(req);
  await rateLimit("delete", a.username, 3, 3600);
  const { confirm } = await readJson<{ confirm?: string }>(req);
  if ((confirm ?? "").toLowerCase() !== a.username.toLowerCase()) throw E.bad("اكتب اسم المستخدم للتأكيد.", "Type your username to confirm.");
  const u = a.username;
  const del = async (t: string, col = "username") => must(await db().from(t).delete().eq(col, u));
  for (const t of ["hl_weight_logs", "hl_habit_logs", "hl_diet_plans", "hl_weekly_reports", "hl_user_challenges", "hl_streaks", "hl_badges", "hl_favourites", "hl_recipe_likes", "hl_recipe_messages", "hl_group_challenge_members", "hl_push_subscriptions", "hl_food_log", "hl_duos", "hl_week_offers", "hl_payment_events", "hl_ai_requests"]) {
    if (t === "hl_ai_requests") continue; // recipes reference requests: delete recipes first
    await del(t);
  }
  const mine = must(await db().from("hl_recipes").select("id").eq("username", u)) as { id: string }[];
  if (mine.length) must(await db().from("hl_challenges").delete().in("id", mine.map((r) => `ai_${r.id}`)));
  await del("hl_recipes");
  await del("hl_ai_requests");
  // referral rows are kept (usernames only) so the per-inviter cap and one-reward-per-invite rules survive deletion
  await del("hl_group_challenge_checks");
  must(await db().from("hl_profiles").update({
    age: null, sex: null, weight_kg: null, height_cm: null, goal: null, activity: null, conditions: [], allergies: [], dislikes: null, equipment: [], fitness_level: null, avoid_joints: [], household: null, disclaimer_accepted_at: null, ai_consent_at: null, ai_share_health: false,
    leaderboard_visible: false, deleted_at: new Date().toISOString(), token_version: (a.profile.token_version ?? 0) + 1, updated_at: new Date().toISOString(),
  }).eq("username", u));
  return ok({ deleted: true });
});
