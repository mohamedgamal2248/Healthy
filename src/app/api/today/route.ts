import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { ensureToday, reminderFrom } from "@/server/challenges";
import { currentOffer } from "@/server/next-week";
import { effectiveStreak, freezeAvailable, isFrozen } from "@/lib/streak";
import { mealsFromPlanDay, mealsOfTheDay } from "@/server/meals";
import { planToday } from "@/server/autolog";
import { balancesFrom } from "@/server/credits";
import { checkedInToday, currentGroup, groupCounts } from "@/server/community";
import { unfinishedPurchase } from "@/server/purchases";
import { homeRegion } from "@/lib/region";
import { TRIAL_CREDITS } from "@/config/pricing";
import { foodFromRows, targetFrom, type Row } from "@/server/food";
import { addDays, weekStart } from "@/lib/dates";

type Bundle = {
  streak: { current_streak: number; longest_streak: number; last_completed_date: string | null; total_completed: number; freeze_used_on: string | null } | null;
  badges: { badge_key: string; earned_at: string }[]; favs: string[]; last_habit: string | null; trial: boolean; coach: boolean; done: string[];
  food: Row[]; plan_target: number | null; group_days: number | null; group_joined: boolean;
  balances: { plan: number; pack: number; trial: number; plan_expires_at: string | null; plan_key?: string | null } | null;
};

export const GET = route(async (req) => {
  const t0 = Date.now();
  const a = await requireUser(req);
  const t1 = Date.now();
  const timed = <T,>(p: Promise<T>, k: string, m: Record<string, number>) => p.then((v) => { m[k] = Date.now() - t1; return v; });
  const tm: Record<string, number> = {};
  // Three parallel calls in total: today's challenges (may insert today's picks), the cached catalogue, and ONE
  // database function that returns everything else per user (streak, badges, diary, balances, group...).
  const kyc = !!a.profile.kyc_verified;
  const [{ rows, swapUsed }, rotation, bundle, planDay, group, nextWeek, unfinished, checked] = await Promise.all([
    timed(ensureToday(a), "challenges", tm),
    timed(mealsOfTheDay(a.today, homeRegion(a.profile)), "meals", tm),
    timed(Promise.resolve(db().rpc("hl_today_bundle", { p_user: a.username, p_today: a.today, p_week: weekStart(a.today), p_kyc: kyc })).then((r) => must(r) as Bundle), "bundle", tm),
    timed(planToday(a), "plan", tm),
    timed(kyc ? currentGroup(a.today).then(async (g) => ({ g, counts: await groupCounts(g, a.today) })).catch(() => null) : Promise.resolve(null), "group", tm),
    timed(currentOffer(a.username, a.today).catch(() => null), "nextweek", tm),
    timed(unfinishedPurchase(a.username).catch(() => null), "unfinished", tm),
    timed(kyc ? checkedInToday(a.username, a.today).catch(() => false) : Promise.resolve(false), "checkin", tm),
  ]);
  // The meals shown are the ones in the person's own weekly plan for today; without a plan (or for a slot an AI recipe fills) the daily rotation is used.
  const dayPlan = planDay.day;
  const fromPlan = dayPlan ? await mealsFromPlanDay(dayPlan.slots) : null;
  const eaten: Record<string, string> = {};
  for (const r of bundle.food) if (r.date === a.today && r.source === "meal" && r.source_id && !eaten[r.source_id]) eaten[r.source_id] = r.id;
  const snacks = (dayPlan?.slots ?? []).filter((s) => s.type === "snack").map((s) => ({ id: s.meal_id ?? null, name_ar: s.name_ar ?? "", name_en: s.name_en ?? "", servings: s.servings, calories: s.calories, protein_g: s.protein_g }));
  const meals = fromPlan ? { breakfast: fromPlan.breakfast ?? rotation.breakfast, lunch: fromPlan.lunch ?? rotation.lunch, dinner: fromPlan.dinner ?? rotation.dinner } : rotation;
  const st = bundle.streak;
  const streak = { current: st?.current_streak ?? 0, longest: st?.longest_streak ?? 0, last: st?.last_completed_date ?? null, total: st?.total_completed ?? 0, freezeUsed: st?.freeze_used_on ?? null };
  const reminder = reminderFrom(a.today, streak.last, bundle.last_habit);
  const balances = kyc ? balancesFrom(bundle.balances) : null;
  const community = group ? { title_ar: group.g.title_ar, title_en: group.g.title_en, members: Number(group.counts.members), checkedToday: Number(group.counts.checked), joined: bundle.group_joined, myDays: bundle.group_days ?? 0, checkedMe: checked } : null;
  const tf = foodFromRows(a, bundle.food, targetFrom(a, bundle.plan_target), 3);
  const food = tf.day;
  const recent = tf.recent;
  const badges = bundle.badges;
  const favs = bundle.favs;
  // Week strip: the last 7 local days with whether a challenge was done and whether food was logged.
  const from = addDays(a.today, -6);
  const doneSet = new Set(bundle.done);
  const week = Array.from({ length: 7 }, (_, i) => { const d = addDays(from, i); return { date: d, challenge: doneSet.has(d), food: tf.foodDates.has(d) }; });
  return ok({
    date: a.today,
    challenges: rows,
    swapUsed,
    streak: { current: effectiveStreak(streak, a.today), longest: streak.longest, total: streak.total, frozen: isFrozen(streak, a.today), freezeReady: freezeAvailable(streak, a.today) },
    completedToday: rows.filter((r) => r.status === "completed").length,
    meals,
    mealsFromPlan: !!fromPlan,
    snacks,
    // meal id -> diary entry id for the plan meals the person already confirmed today (so the page can show "eaten" and undo it)
    eaten,
    badges,
    favourites: favs,
    reminder,
    balances,
    community,
    nextWeek,
    unfinished,
    starter: { rewarded: bundle.trial, reward: TRIAL_CREDITS },
    checklist: { profile: !!a.profile.disclaimer_accepted_at, challenge: streak.total > 0, coach: bundle.coach },
    food: { totals: food.totals, calories: food.totals.calories, target: food.target, targets: food.targets, entries: food.entries.length, recent },
    week,
    profileReady: !!a.profile.disclaimer_accepted_at,
  }, { headers: { "Server-Timing": [`auth;dur=${t1 - t0}`, ...Object.entries(tm).map(([k, v]) => `${k};dur=${v}`), `total;dur=${Date.now() - t0}`].join(", ") } });
});
