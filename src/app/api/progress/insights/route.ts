import { db, must } from "@/server/supabase";
import { ok, route, E } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { hasActivePlan } from "@/server/credits";
import { dailyTarget } from "@/server/food";
import { addDays } from "@/lib/dates";
import { buildInsights, type FoodRow, type HabitRow } from "@/lib/insights";

/** Healthy Plus: weekly averages, macro split and a best week over the last 30 or 90 days, from the person's own logs (no AI, no credit). */
export const GET = route(async (req) => {
  const a = await requireVerified(req);
  if (!(await hasActivePlan(a.username))) throw E.needPlan();
  const days = new URL(req.url).searchParams.get("days") === "90" ? 90 : 30;
  const from = addDays(a.today, -(days - 1));
  const [food, habits, target] = await Promise.all([
    db().from("hl_food_log").select("date,calories,protein_g,carbs_g,fat_g").eq("username", a.username).gte("date", from).lte("date", a.today).limit(4000),
    db().from("hl_habit_logs").select("date,water_cups,steps").eq("username", a.username).gte("date", from).lte("date", a.today).limit(200),
    dailyTarget(a),
  ]);
  return ok(buildInsights(must(food) as FoodRow[], must(habits) as HabitRow[], a.today, days, target));
});
