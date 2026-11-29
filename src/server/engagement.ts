import { db, must } from "./supabase";
import { notifyEvent } from "./events";
import { weekSummary } from "./weekly";
import { addDays, validTz } from "@/lib/dates";
import { streakRiskText, weeklyText, welcomeNudgeText } from "@/lib/reminder";
import { inTest } from "./experiments";

/** Local date, hour and weekday (0 = Sunday) of an instant in a time zone. */
export function localParts(tz: string, now: Date): { date: string; hour: number; weekday: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: validTz(tz), year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")), weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")) };
}

export const SUMMARY_HOUR = 10;
export const RISK_HOUR = 20;
export const RISK_MIN_STREAK = 3;
/** The welcome nudge goes out between 3 and 30 hours after signing up, only at a sensible local hour (8:00-21:59). */
export const WELCOME_AFTER_H = 3, WELCOME_UNTIL_H = 30, WELCOME_FROM_HOUR = 8, WELCOME_TO_HOUR = 21;

type P = { username: string; language: string | null; timezone: string | null; goal: string | null };

/**
 * Hourly: (1) on Sunday at 10:00 local, a summary of the week that just ended for people who were active in it; (2) at 20:00 local,
 * a kind nudge for a streak of 3+ days that is still alive but has nothing done today. Each is claimed once per person and local day
 * through the notice log, respects the "events" opt-out, and never throws.
 */
export async function runEngagement(now = new Date()): Promise<{ weekly: number; risk: number; welcome: number }> {
  const out = { weekly: 0, risk: 0, welcome: 0 };
  const since = new Date(now.getTime() - 14 * 86400_000).toISOString();
  const people = must(await db().from("hl_profiles").select("username,language,timezone,goal").is("deleted_at", null).gte("last_seen_at", since).limit(3000)) as P[];
  const local = people.map((p) => ({ p, l: localParts(p.timezone ?? "", now) }));

  for (const { p, l } of local.filter((x) => x.l.weekday === 0 && x.l.hour === SUMMARY_HOUR)) {
    try {
      const w = await weekSummary(p.username, addDays(l.date, -1), p.goal, l.date);
      if (w.activeDays === 0) continue; // nothing to celebrate: stay quiet rather than nag
      await notifyEvent(p.username, `weekly_${l.date}`, (lang) => weeklyText(w, lang), "/progress");
      out.weekly++;
    } catch (e) { console.error("[engagement] weekly", e instanceof Error ? e.message : e); }
  }

  const evening = local.filter((x) => x.l.hour === RISK_HOUR);
  if (evening.length) {
    const rows = must(await db().from("hl_streaks").select("username,current_streak,last_completed_date").in("username", evening.map((x) => x.p.username)).gte("current_streak", RISK_MIN_STREAK)) as { username: string; current_streak: number; last_completed_date: string | null }[];
    const by = new Map(rows.map((r) => [r.username, r]));
    for (const { p, l } of evening) {
      const s = by.get(p.username);
      if (!s || s.last_completed_date !== addDays(l.date, -1)) continue; // alive from yesterday and not done today
      if (!(await inTest(p.username, "risk_nudge"))) continue; // control group of the experiment
      try { await notifyEvent(p.username, `risk_${l.date}`, (lang) => streakRiskText({ streak: s.current_streak, lang }), "/today"); out.risk++; }
      catch (e) { console.error("[engagement] risk", e instanceof Error ? e.message : e); }
    }
  }

  // People who signed up a few hours ago and have not logged a meal or finished a challenge: one nudge, ever (the notice log is the claim).
  const fresh = must(await db().from("hl_profiles").select("username,language,timezone,goal").is("deleted_at", null)
    .lte("created_at", new Date(now.getTime() - WELCOME_AFTER_H * 3600_000).toISOString()).gte("created_at", new Date(now.getTime() - WELCOME_UNTIL_H * 3600_000).toISOString()).limit(1000)) as P[];
  const ok = fresh.filter((p) => { const h = localParts(p.timezone ?? "", now).hour; return h >= WELCOME_FROM_HOUR && h <= WELCOME_TO_HOUR; });
  if (ok.length) {
    const names = ok.map((p) => p.username);
    const [ate, did] = await Promise.all([
      db().from("hl_food_log").select("username").in("username", names).eq("auto", false).limit(5000),
      db().from("hl_user_challenges").select("username").in("username", names).eq("status", "completed").limit(5000),
    ]);
    const active = new Set([...(must(ate) as { username: string }[]), ...(must(did) as { username: string }[])].map((r) => r.username));
    for (const p of ok.filter((x) => !active.has(x.username))) {
      try { await notifyEvent(p.username, "welcome_first_meal", (lang) => welcomeNudgeText(lang), "/today"); out.welcome++; }
      catch (e) { console.error("[engagement] welcome", e instanceof Error ? e.message : e); }
    }
  }
  return out;
}
