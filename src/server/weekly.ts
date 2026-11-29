import { db, must } from "./supabase";
import { loadStreak } from "./challenges";
import { addDays } from "@/lib/dates";
import { effectiveStreak } from "@/lib/streak";
import type { WeekSummary } from "@/lib/reminder";

/** Numbers for the 7 days ending on `endDate`: active days, finished challenges, days with food logged, weight change and the streak. */
export async function weekSummary(username: string, endDate: string, goal: string | null, today: string): Promise<WeekSummary & { start: string; end: string }> {
  const start = addDays(endDate, -6);
  const [days, ch, food, wt, st] = await Promise.all([
    db().from("hl_user_days").select("day").eq("username", username).gte("day", start).lte("day", endDate),
    db().from("hl_user_challenges").select("date").eq("username", username).eq("status", "completed").gte("date", start).lte("date", endDate),
    db().from("hl_food_log").select("date").eq("username", username).eq("auto", false).gte("date", start).lte("date", endDate).limit(500),
    db().from("hl_weight_logs").select("weight_kg,logged_date").eq("username", username).gte("logged_date", start).lte("logged_date", endDate).order("logged_date", { ascending: true }).limit(50),
    loadStreak(username),
  ]);
  const weights = must(wt) as { weight_kg: number | string; logged_date: string }[];
  const delta = weights.length >= 2 ? Number(weights[weights.length - 1].weight_kg) - Number(weights[0].weight_kg) : null;
  const toward = delta === null ? false : goal === "lose" ? delta < 0 : goal === "gain" ? delta > 0 : Math.abs(delta) <= 1;
  return {
    start, end: endDate,
    activeDays: new Set((must(days) as { day: string }[]).map((r) => r.day)).size,
    challenges: (must(ch) as unknown[]).length,
    foodDays: new Set((must(food) as { date: string }[]).map((r) => r.date)).size,
    weightDelta: delta, towardGoal: toward, streak: effectiveStreak(st, today),
  };
}
