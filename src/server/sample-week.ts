import { buildWeekPlan, planPool, type PlanMealRef } from "@/lib/planner";
import { MEAL_SEEDS } from "@/data/meals";

export type SampleDay = { total_kcal: number; protein_g: number; slots: { type: "breakfast" | "lunch" | "dinner" | "snack"; name_ar: string; name_en: string; servings: number; calories: number }[] };
export type SampleWeek = { target: number; days: SampleDay[] };

const TARGET = 2000;
/** A varied week (few repeated eggs) that opens with foul medames. */
const FIRST_SEED = 1156;
let cached: SampleWeek | null = null;

/**
 * The example shown before anyone pays: a real week from the same planner subscribers use (Egyptian menu, 2,000 kcal, no conditions).
 * The seed is fixed so that the week opens with foul medames and baladi bread, the meal on the welcome screen.
 */
export function sampleWeek(): SampleWeek {
  if (cached) return cached;
  const meals = planPool(MEAL_SEEDS as unknown as PlanMealRef[], false, "egypt");
  const build = (n: number) => buildWeekPlan({ meals, calorieTarget: TARGET, conditions: [], goal: "maintain", weekStart: "2026-01-04", seed: `sample-${n}`, weightKg: 75 }).days;
  const good = (w: ReturnType<typeof build>) => w[0].slots.some((s) => s.meal_id === "foul-balady");
  let days = build(FIRST_SEED);
  for (let n = 0; n < 300 && !good(days); n++) days = build(n); // only when the catalogue changed enough to move the picks
  cached = { target: TARGET, days: days.map((d) => ({ total_kcal: d.total_kcal, protein_g: Math.round(d.slots.reduce((n, s) => n + s.protein_g, 0)), slots: d.slots.map((s) => ({ type: s.type, name_ar: s.name_ar, name_en: s.name_en, servings: s.servings, calories: s.calories })) })) };
  return cached;
}
