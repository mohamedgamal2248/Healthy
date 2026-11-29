import { db, must } from "@/server/supabase";
import { ok, route, E } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { hasActivePlan } from "@/server/credits";
import { rateLimit } from "@/server/ratelimit";
import { addDays } from "@/lib/dates";
import { toCsv } from "@/lib/insights";

/** Healthy Plus: your own data as CSV (food log or weight log, last 12 months). The browser turns the text into a file. */
export const GET = route(async (req) => {
  const a = await requireVerified(req);
  if (!(await hasActivePlan(a.username))) throw E.needPlan();
  await rateLimit("export", a.username, 6, 3600);
  const kind = new URL(req.url).searchParams.get("kind") === "weight" ? "weight" : "food";
  const from = addDays(a.today, -365);
  if (kind === "weight") {
    const rows = must(await db().from("hl_weight_logs").select("logged_date,weight_kg,is_official").eq("username", a.username).gte("logged_date", from).order("logged_date").limit(1000)) as { logged_date: string; weight_kg: number | string; is_official: boolean }[];
    return ok({ name: `healthy-weight-${a.today}.csv`, csv: toCsv(["date", "weight_kg", "official"], rows.map((r) => [r.logged_date, r.weight_kg, r.is_official ? "yes" : "no"])) });
  }
  const rows = must(await db().from("hl_food_log").select("date,name,calories,protein_g,carbs_g,fat_g").eq("username", a.username).gte("date", from).order("date").limit(10000)) as { date: string; name: string; calories: number; protein_g: number | string; carbs_g: number | string | null; fat_g: number | string | null }[];
  return ok({ name: `healthy-food-${a.today}.csv`, csv: toCsv(["date", "name", "calories", "protein_g", "carbs_g", "fat_g"], rows.map((r) => [r.date, r.name, r.calories, r.protein_g, r.carbs_g, r.fat_g])) });
});
