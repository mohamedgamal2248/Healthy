import { addDays } from "./dates";

/**
 * The streak a pair builds together: consecutive days on which BOTH finished a challenge, counted back from today.
 * Today is still open (it never breaks the streak), and one missed day is forgiven per challenge ("grace day").
 */
export function sharedStreak(from: string, to: string, today: string, mine: Set<string>, theirs: Set<string>): { streak: number; graceUsed: boolean } {
  let streak = 0, grace = false, pending = false, confirmed = false;
  for (let d = to; d >= from; d = addDays(d, -1)) {
    if (mine.has(d) && theirs.has(d)) { streak++; if (pending) confirmed = true; continue; }
    if (d === today) continue;
    if (grace) break;
    grace = true; pending = true;
  }
  return { streak, graceUsed: confirmed };
}
