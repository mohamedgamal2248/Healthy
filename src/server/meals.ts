import { db, must } from "./supabase";
import { ensureSeeded } from "./seed";
import { forget, memo } from "./memo";
import { dayNumber } from "@/lib/dates";
import type { MealIngredient } from "@/data/meals";

export type MealRow = {
  id: string; meal_type: "breakfast" | "lunch" | "dinner"; name_ar: string; name_en: string; photo_url: string | null;
  time_min: number; calories: number; protein_g: number; why_ar: string; why_en: string;
  cuisine: "egyptian" | "international"; region: string; origin_ar: string | null; origin_en: string | null;
  ingredients_en: { item: string; qty: string }[] | null; steps_en: string[] | null;
  tags: string[]; ingredients: MealIngredient[]; missing_keys?: string[]; ingredient_keys: string[]; steps: string[]; active: boolean;
};

let mealsCache: { at: number; rows: MealRow[] } | null = null;
const CATALOGUE_TTL_MS = 60_000;
let mealsLoading: Promise<MealRow[]> | null = null;
export const invalidateCatalogueCache = () => { mealsCache = null; forget("motd:"); forget("meal-index"); };

/** The whole active catalogue (~110 rows) cached in memory for a minute: every list / daily pick reads this. */
async function activeMeals(): Promise<MealRow[]> {
  if (mealsCache && Date.now() - mealsCache.at < CATALOGUE_TTL_MS) return mealsCache.rows;
  // Concurrent requests on a cold instance share ONE catalogue read instead of each downloading the full table.
  mealsLoading ??= (async () => {
    await ensureSeeded();
    const rows = must(await db().from("hl_meals").select("*").eq("active", true).order("meal_type").order("id")) as MealRow[];
    mealsCache = { at: Date.now(), rows };
    return rows;
  })().finally(() => { mealsLoading = null; });
  return mealsLoading;
}

/** Pantry basics assumed to be at home when matching "I have these ingredients". */
export const PANTRY_KEYS = new Set(["onion", "garlic", "lemon"]);
const MAX_MISSING = 2;

export async function listMeals(f: { cuisine?: string; region?: string; type?: string; tags?: string[]; have?: string[]; q?: string }): Promise<MealRow[]> {
  const q = f.q?.trim();
  const base = (await activeMeals()).filter(
    (m) =>
      (!f.cuisine || (f.cuisine !== "egyptian" && f.cuisine !== "international") || m.cuisine === f.cuisine) &&
      (!f.region || m.region === f.region) &&
      (!f.type || m.meal_type === f.type) &&
      (!f.tags?.length || f.tags.every((t) => m.tags.includes(t))) &&
      (!q || m.name_ar.includes(q) || m.name_en.toLowerCase().includes(q.toLowerCase())),
  );
  if (!f.have?.length) return base;
  return matchByIngredients(base, f.have);
}

/**
 * "I have these ingredients": rank by what is missing. 0 missing = ready to cook; up to 2 missing = almost there.
 * Salt, oil, spices and (onion, garlic, lemon) are assumed available.
 */
export function matchByIngredients<T extends { id: string; ingredient_keys: string[] }>(meals: T[], haveList: string[]): (T & { missing_keys: string[] })[] {
  {
    const have = new Set(haveList);
    return meals
    .map((m) => {
      const needed = m.ingredient_keys.filter((k) => !PANTRY_KEYS.has(k));
      const missing = needed.filter((k) => !have.has(k));
      const matched = needed.length - missing.length;
      return { m: { ...m, missing_keys: missing }, missing: missing.length, matched, needed: needed.length };
    })
    .filter((x) => x.missing <= MAX_MISSING && (x.matched >= 1 || x.needed === 0))
    .sort((x, y) => x.missing - y.missing || y.matched - x.matched || (x.m.id < y.m.id ? -1 : 1))
    .map((x) => x.m);
  }
}

export async function getMeal(id: string): Promise<MealRow | null> {
  return must(await db().from("hl_meals").select("*").eq("id", id).maybeSingle()) as MealRow | null;
}

/**
 * Breakfast / lunch / dinner of the day: admin override first, otherwise a daily rotation.
 * The answer is the same for everyone on the same date and regional menu, so it is cached per instance: a cold instance reads a small
 * id index and the three chosen rows instead of downloading the whole catalogue.
 */
export function mealsOfTheDay(date: string, region: string = "egypt"): Promise<Record<"breakfast" | "lunch" | "dinner", MealRow | null>> {
  return memo(`motd:${date}:${region}`, 60_000, async () => {
    const [index, overrides] = await Promise.all([
      memo("meal-index", 5 * 60_000, async () => {
        await ensureSeeded();
        return must(await db().from("hl_meals").select("id,meal_type,region").eq("active", true)) as { id: string; meal_type: string; region: string | null }[];
      }),
      must(await db().from("hl_meal_overrides").select("meal_type, meal_id").eq("date", date)) as { meal_type: string; meal_id: string }[],
    ]);
    const ov = new Map(overrides.map((o) => [o.meal_type, o.meal_id]));
    const pickId = (type: "breakfast" | "lunch" | "dinner") => {
      const all = index.filter((m) => m.meal_type === type);
      const forced = ov.get(type);
      if (forced && all.some((m) => m.id === forced)) return forced;
      const local = all.filter((m) => m.region === region);
      const ofType = (local.length >= 4 ? local : all).map((m) => m.id).sort(); // dishes people actually cook where they live
      return ofType.length ? ofType[dayNumber(date) % ofType.length] : null;
    };
    const ids = { breakfast: pickId("breakfast"), lunch: pickId("lunch"), dinner: pickId("dinner") };
    const wanted = Object.values(ids).filter((x): x is string => !!x);
    const rows = wanted.length ? (must(await db().from("hl_meals").select("*").in("id", wanted)) as MealRow[]) : [];
    const byId = new Map(rows.map((r) => [r.id, r]));
    return { breakfast: byId.get(ids.breakfast ?? "") ?? null, lunch: byId.get(ids.lunch ?? "") ?? null, dinner: byId.get(ids.dinner ?? "") ?? null };
  });
}

export type PlanMealSlot = { type: string; source: string; meal_id?: string | null; servings: number; calories: number; protein_g: number };
export type TodayMeal = MealRow & { servings?: number };

/**
 * The three main meals of the person's OWN plan for today (breakfast, lunch, dinner), shown with the portion and the calories
 * and protein of that portion, so the Today page matches the weekly plan. A slot filled by an AI recipe (no catalogue meal)
 * is left empty rather than replaced by an unrelated dish.
 */
export async function mealsFromPlanDay(slots: PlanMealSlot[]): Promise<Record<"breakfast" | "lunch" | "dinner", TodayMeal | null>> {
  const main = slots.filter((s) => (s.type === "breakfast" || s.type === "lunch" || s.type === "dinner") && s.source === "catalogue" && s.meal_id);
  const ids = [...new Set(main.map((s) => s.meal_id as string))];
  const rows = ids.length ? (must(await db().from("hl_meals").select("*").in("id", ids)) as MealRow[]) : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const pick = (type: "breakfast" | "lunch" | "dinner"): TodayMeal | null => {
    const s = main.find((x) => x.type === type);
    const m = s ? byId.get(s.meal_id as string) : undefined;
    return s && m ? { ...m, calories: s.calories, protein_g: s.protein_g, servings: s.servings } : null;
  };
  return { breakfast: pick("breakfast"), lunch: pick("lunch"), dinner: pick("dinner") };
}
