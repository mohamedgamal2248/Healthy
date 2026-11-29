import { addDays, dayNumber } from "./dates";

/**
 * The streak a pair builds together: consecutive days on which BOTH finished a challenge, counted back from today.
 * Today is still open (it never breaks the streak). One missed day is forgiven ("grace day"), and the grace comes back
 * after a clean week: a second miss within 7 days of a forgiven one breaks the streak.
 * `graceUsed` is true when a grace day was spent within the last 7 days (so the next miss would break it).
 */
export function sharedStreak(from: string, to: string, today: string, mine: Set<string>, theirs: Set<string>): { streak: number; graceUsed: boolean } {
  let streak = 0;
  let lastGrace: string | null = null; // most recent (in time) forgiven day found while walking backwards
  let pending: string | null = null;   // a miss waiting to be confirmed by an earlier shared day
  let recent = false;
  for (let d = to; d >= from; d = addDays(d, -1)) {
    if (mine.has(d) && theirs.has(d)) {
      streak++;
      if (pending) { if (dayNumber(today) - dayNumber(pending) < 7) recent = true; lastGrace = pending; pending = null; }
      continue;
    }
    if (d === today) continue;
    if (pending) break;                                   // two misses in a row
    if (lastGrace && dayNumber(lastGrace) - dayNumber(d) < 7) break; // grace was already spent less than a week earlier
    pending = d;
  }
  return { streak, graceUsed: recent };
}
