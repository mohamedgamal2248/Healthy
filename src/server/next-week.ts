import { db, must } from "./supabase";
import { E } from "./http";
import type { Auth } from "./auth";
import { activePool, personaliseTitle, pickDay, rowsForDay } from "./challenges";
import { addDays, dayDiff } from "@/lib/dates";
import { FOCUSES, OFFER_DAYS, type Focus } from "@/lib/next-week";

type Row = { username: string; completed_on: string; streak: number; seen_at: string | null; answer: "accepted" | "declined" | null; focus: Focus | null; starts_on: string | null };
export type WeekOffer =
  | { state: "offer"; completed_on: string; streak: number; seen: boolean }
  | { state: "running"; focus: Focus; starts_on: string; day: number };

/** What Today shows: an unanswered offer for a week, or the focus week that was accepted (day 0 = starts tomorrow). */
export async function currentOffer(username: string, today: string): Promise<WeekOffer | null> {
  const rows = must(await db().from("hl_week_offers").select("*").eq("username", username).gte("completed_on", addDays(today, -(OFFER_DAYS * 2 + 1))).order("completed_on", { ascending: false }).limit(3)) as Row[];
  const latest = rows[0];
  if (latest && !latest.answer && dayDiff(today, latest.completed_on) <= OFFER_DAYS) return { state: "offer", completed_on: latest.completed_on, streak: latest.streak, seen: !!latest.seen_at };
  const run = rows.find((r) => r.answer === "accepted" && r.starts_on && r.focus && dayDiff(today, r.starts_on) <= 6);
  return run ? { state: "running", focus: run.focus!, starts_on: run.starts_on!, day: Math.max(0, dayDiff(today, run.starts_on!) + 1) } : null;
}

/** The week that just ended (numbers) and the real next seven days for each focus: the same picks the app will assign. */
export async function offerDetails(a: Auth) {
  const o = await currentOffer(a.username, a.today);
  if (o?.state !== "offer") throw E.notFound();
  const from = addDays(o.completed_on, -6);
  const count = async (q: PromiseLike<{ data: unknown; error: unknown }>) => new Set((must((await q) as never) as { date: string }[]).map((r) => r.date)).size;
  const done = must(await db().from("hl_user_challenges").select("date").eq("username", a.username).eq("status", "completed").gte("date", from).lte("date", o.completed_on)) as { date: string }[];
  const [foodDays, waterDays, pool] = await Promise.all([
    count(db().from("hl_food_log").select("date").eq("username", a.username).eq("auto", false).gte("date", from).lte("date", o.completed_on).limit(500)),
    count(db().from("hl_habit_logs").select("date").eq("username", a.username).gt("water_cups", 0).gte("date", from).lte("date", o.completed_on)),
    activePool(),
  ]);
  const starts = await startDay(a);
  const plans = Object.fromEntries(FOCUSES.map((f) => [f, Array.from({ length: 7 }, (_, i) => {
    const date = addDays(starts, i);
    const c = pickDay(pool, a.username, date, { focus: f, starts_on: starts })[0];
    return { date, ...(c ? personaliseTitle(c, a) : { title_ar: "", title_en: "" }) };
  })]));
  return { offer: o, summary: { challenges: done.length, food_days: foodDays, water_days: waterDays }, starts_on: starts, plans };
}

/** Today's challenges are already on the page, so a new focus starts tomorrow (or today when none were assigned yet). */
async function startDay(a: Auth): Promise<string> {
  const rows = await rowsForDay(a.username, a.today);
  return rows.some((r) => !r.challenge_id.startsWith("ai_")) ? addDays(a.today, 1) : a.today;
}

export async function markSeen(a: Auth, completedOn: string) {
  must(await db().from("hl_week_offers").update({ seen_at: new Date().toISOString() }).eq("username", a.username).eq("completed_on", completedOn).is("seen_at", null));
}

/** The first answer is final for that week (a second tap or another tab changes nothing). */
export async function answerOffer(a: Auth, completedOn: string, accept: boolean, focus: Focus | null) {
  const o = await currentOffer(a.username, a.today);
  if (o?.state !== "offer" || o.completed_on !== completedOn) return { offer: o };
  if (accept && !focus) throw E.bad();
  const now = new Date().toISOString();
  await markSeen(a, completedOn);
  must(await db().from("hl_week_offers").update(accept ? { answer: "accepted", focus, starts_on: await startDay(a), answered_at: now } : { answer: "declined", answered_at: now }).eq("username", a.username).eq("completed_on", completedOn).is("answer", null));
  return { offer: await currentOffer(a.username, a.today) };
}
