import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireCron } from "@/server/cron-auth";
import { dropSubscription, pushConfigured, sendPush, type Sub } from "@/server/push";
import { NOTIFY_BATCH, sendPiNotifications, type PiNotification } from "@/server/pi-notify";
import { comebackText, expiryText, inLang, LIFECYCLE_DAYS, lifecycleText, seedOf, smartReminderText } from "@/lib/reminder";
import { notifyLang } from "@/lib/lang";
import { runEngagement } from "@/server/engagement";
import { processDueBroadcasts } from "@/server/broadcast";
import { daySnapshots } from "@/server/reminder-context";
import { addDays, dayDiff } from "@/lib/dates";

export const maxDuration = 120;
const BATCH = 500;
const MAX_ROUNDS = 20; // up to 10,000 people per run; later runs pick up the rest

type Claimed = { username: string; pi_uid: string | null; language: string | null; notify_pi: boolean; title: string; body: string };
type Out = { broadcasts?: number; engagement?: { weekly: number; risk: number; welcome: number }; due: number; pi: { requested: number; delivered: number; errors: number }; push: { devices: number; sent: number; removed: number; failed: number }; expiry: number };

/** Send one notification to a person on every channel they allow (Pi Notification Center + their registered browsers). */
async function deliver(items: Claimed[], out: Out, kind: "reminder" | "expiry") {
  // Log first so the owner can see how many of these led to opening the app. A logging problem never blocks sending.
  if (items.length) { try { must(await db().from("hl_notif_log").insert(items.map((i) => ({ username: i.username, kind })))); } catch (e) { console.error("[reminders] log", e instanceof Error ? e.message : e); } }
  const pi: PiNotification[] = items.filter((i) => i.notify_pi && i.pi_uid).map((i) => ({ user_uid: i.pi_uid!, title: i.title, body: i.body, subroute: "/today" }));
  for (let k = 0; k < pi.length; k += NOTIFY_BATCH) {
    const r = await sendPiNotifications(pi.slice(k, k + NOTIFY_BATCH));
    out.pi.requested += r.requested; out.pi.delivered += r.delivered; if (r.error) out.pi.errors++;
  }
  if (!pushConfigured()) return;
  const byUser = new Map(items.map((i) => [i.username, i]));
  const names = [...byUser.keys()];
  for (let k = 0; k < names.length; k += 200) {
    const subs = must(await db().from("hl_push_subscriptions").select("endpoint,p256dh,auth,username").in("username", names.slice(k, k + 200))) as (Sub & { username: string })[];
    out.push.devices += subs.length;
    for (const s of subs) {
      const it = byUser.get(s.username)!;
      const r = await sendPush(s, { title: it.title, body: it.body }, { urgency: "high" }); // high priority so phones deliver it with the browser closed
      if (r === "ok") out.push.sent++;
      else if (r === "gone") { await dropSubscription(s.endpoint); out.push.removed++; }
      else out.push.failed++;
    }
  }
}

/**
 * Hourly job (database scheduler; Vercel Cron is the daily fallback). Each person is reminded at THEIR chosen local hour,
 * once per local day, only if they have not done a challenge yet, and less and less often once they stop visiting (see hl_reminder_due). Claiming happens in SQL, so overlapping runs never double-send.
 */
export const GET = route(async (req) => {
  requireCron(req);
  const out: Out = { due: 0, pi: { requested: 0, delivered: 0, errors: 0 }, push: { devices: 0, sent: 0, removed: 0, failed: 0 }, expiry: 0 };

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const rows = must(await db().rpc("hl_claim_reminders", { p_limit: BATCH })) as { username: string; pi_uid: string | null; language: string | null; current_streak: number; last_completed_date: string | null; local_date: string; notify_pi: boolean; timezone: string | null; language_set_at: string | null; idle: number }[];
    if (!rows.length) break;
    out.due += rows.length;
    // The text is built from each person's real day (calories and protein left, or "log your first meal"). If that lookup
    // fails the plain challenge reminder still goes out.
    const days = await daySnapshots(rows.map((r) => ({ username: r.username, local_date: r.local_date }))).catch((e) => { console.error("[reminders] day snapshot", e instanceof Error ? e.message : e); return new Map(); });
    // People in their first week get a line that fits their stage (day 1, 3 and 7 after signing up) instead of the usual reminder.
    const names = rows.map((r) => r.username);
    const [created, foodEver] = await Promise.all([
      db().from("hl_profiles").select("username,created_at").in("username", names),
      db().from("hl_food_log").select("username").in("username", names).eq("auto", false).limit(5000),
    ]).catch(() => [null, null] as const);
    const born = new Map(((created ? must(created) : []) as { username: string; created_at: string }[]).map((x) => [x.username, x.created_at.slice(0, 10)]));
    const ate = new Set(((foodEver ? must(foodEver) : []) as { username: string }[]).map((x) => x.username));
    await deliver(rows.map((r) => {
      const alive = !!r.last_completed_date && r.last_completed_date >= addDays(r.local_date, -1); // a stale streak number would mislead
      const lang = notifyLang(r);
      const seed = seedOf(`${r.username}:${r.local_date}`);
      const to = { username: r.username, pi_uid: r.pi_uid, language: r.language, notify_pi: r.notify_pi };
      const since = born.has(r.username) ? dayDiff(r.local_date, born.get(r.username)!) : -1;
      const life = (LIFECYCLE_DAYS as readonly number[]).includes(since) ? lifecycleText({ day: since, streak: alive ? r.current_streak : 0, hasFood: ate.has(r.username), lang }) : null;
      if (life) return { ...to, ...inLang(lang, life) };
      if (r.idle >= 7) return { ...to, ...inLang(lang, comebackText({ lang, seed })) }; // the weekly note for someone who is away
      const t = smartReminderText({ streak: alive ? r.current_streak : 0, lang, day: days.get(r.username) ?? null, seed });
      return { ...to, ...inLang(lang, t) };
    }), out, "reminder");
    if (rows.length < BATCH) break;
  }

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const rows = must(await db().rpc("hl_claim_expiry_notices", { p_limit: BATCH })) as { username: string; pi_uid: string | null; language: string | null; expires_at: string; notify_pi: boolean }[];
    if (!rows.length) break;
    out.expiry += rows.length;
    await deliver(rows.map((r) => {
      const daysLeft = Math.ceil((Date.parse(r.expires_at) - Date.now()) / 86400_000);
      return { username: r.username, pi_uid: r.pi_uid, language: r.language, notify_pi: r.notify_pi, ...inLang(notifyLang(r), expiryText({ daysLeft, lang: notifyLang(r) })) };
    }), out, "expiry");
    if (rows.length < BATCH) break;
  }
  try { out.engagement = await runEngagement(); } catch (e) { console.error("[reminders] engagement", e instanceof Error ? e.message : e); }
  try { out.broadcasts = await processDueBroadcasts(); } catch (e) { console.error("[reminders] broadcasts", e instanceof Error ? e.message : e); }
  return ok(out);
});
