import { dayDiff } from "./dates";

export type StreakState = { current: number; longest: number; last: string | null; total: number; /** day a "freeze" bridged one missed day */ freezeUsed?: string | null };

/** One missed day is forgiven automatically, then the freeze recharges after this many days. */
export const FREEZE_COOLDOWN_DAYS = 7;

export function freezeAvailable(s: Pick<StreakState, "freezeUsed">, today: string): boolean {
  return !s.freezeUsed || dayDiff(today, s.freezeUsed) >= FREEZE_COOLDOWN_DAYS;
}

/** True when yesterday was missed but the freeze is still protecting the streak (today's challenge completes it). */
export function isFrozen(s: StreakState, today: string): boolean {
  return !!s.last && dayDiff(today, s.last) === 2 && freezeAvailable(s, today) && s.current > 0;
}

/** Streak as shown today: one missed day is protected by the freeze; a longer gap reads as 0. */
export function effectiveStreak(s: StreakState, today: string): number {
  if (!s.last) return 0;
  const gap = dayDiff(today, s.last);
  if (gap <= 1) return s.current;
  return gap === 2 && freezeAvailable(s, today) ? s.current : 0;
}

/** Apply a completed challenge on `today`. At least one completion per day keeps the streak alive. */
export function applyCompletion(s: StreakState, today: string): StreakState {
  const total = s.total + 1;
  // A day earlier than the last counted one can never move the streak (no going back in time).
  if (s.last !== null && today < s.last) return { ...s, total };
  if (s.last === today) return { ...s, total };
  const gap = s.last !== null ? dayDiff(today, s.last) : null;
  const bridged = gap === 2 && freezeAvailable(s, today); // exactly one missed day, freeze ready
  const continues = gap === 1 || bridged;
  const current = continues ? s.current + 1 : 1;
  return { current, longest: Math.max(s.longest, current), last: today, total, freezeUsed: bridged ? today : s.freezeUsed ?? null };
}

/** A small daily action (a logged meal, a cup of water, a weight, a challenge) keeps the streak alive; only challenges count toward the "total completed" tally. */
export function applyDailyAction(s: StreakState, today: string): StreakState {
  return { ...applyCompletion(s, today), total: s.total };
}

/** Streak levels: a name for where the person is and how far the next one is. No rewards attached: recognition only. */
export const STREAK_LEVELS = [
  { at: 0, ar: "بداية", en: "Starter" },
  { at: 3, ar: "شرارة", en: "Spark" },
  { at: 7, ar: "أسبوع", en: "Week" },
  { at: 14, ar: "ثابت", en: "Steady" },
  { at: 30, ar: "شهر", en: "Month" },
  { at: 60, ar: "قوي", en: "Strong" },
  { at: 100, ar: "بطل", en: "Hero" },
] as const;
export function streakLevel(current: number) {
  let i = 0;
  STREAK_LEVELS.forEach((l, k) => { if (current >= l.at) i = k; });
  const cur = STREAK_LEVELS[i];
  const next = STREAK_LEVELS[i + 1] ?? null;
  return { index: i, ar: cur.ar, en: cur.en, next, toNext: next ? next.at - current : 0, pct: next ? Math.round(((current - cur.at) / (next.at - cur.at)) * 100) : 100 };
}

export function streakBadges(current: number): string[] {
  const out: string[] = [];
  if (current >= 3) out.push("streak_3");
  if (current >= 7) out.push("streak_7");
  if (current >= 14) out.push("streak_14");
  if (current >= 30) out.push("streak_30");
  if (current >= 60) out.push("streak_60");
  if (current >= 100) out.push("streak_100");
  return out;
}
