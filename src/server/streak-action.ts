import { after } from "next/server";
import { db, must } from "./supabase";
import { loadStreak, awardBadges } from "./challenges";
import { notifyEvent } from "./events";
import { STREAK_MILESTONES, streakMilestoneText } from "@/lib/reminder";
import { applyDailyAction } from "@/lib/streak";
import type { Auth } from "./auth";

const touched = new Set<string>(); // "username:day" already counted on this server instance: skips the database for the rest of the day

/**
 * Any small daily action (a logged meal, a cup of water, a weight entry) keeps the streak alive, so a busy day can still count.
 * Idempotent per local day, never throws, and never changes the "total challenges completed" tally. No credits are involved.
 */
export function touchStreakAfter(a: Auth): void {
  after(async () => {
    try {
      const key = `${a.username}:${a.today}`;
      if (touched.has(key)) return;
      const prev = await loadStreak(a.username);
      if (prev.last === a.today) { touched.add(key); return; }
      const next = applyDailyAction(prev, a.today);
      must(await db().from("hl_streaks").upsert({ username: a.username, current_streak: next.current, longest_streak: next.longest, last_completed_date: next.last, total_completed: next.total, freeze_used_on: next.freezeUsed ?? null }, { onConflict: "username" }));
      if (touched.size > 5000) touched.clear();
      touched.add(key);
      await awardBadges(a.username, next.current);
      if ((STREAK_MILESTONES as readonly number[]).includes(next.current)) {
        const days = next.current, record = prev.longest < next.current;
        await notifyEvent(a.username, `streak_${days}`, (lang) => streakMilestoneText({ days, record, lang }));
      }
    } catch (e) { console.error("[streak-action]", e instanceof Error ? e.message : e); }
  });
}
