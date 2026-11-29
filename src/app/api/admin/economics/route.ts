import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { memo } from "@/server/memo";
import { getPiRate } from "@/server/pi-price";

/** Weekly AI cost against Pi revenue (converted at today's rate) and the heaviest AI users of the last 30 days. */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const [data, rate] = await Promise.all([memo("admin-econ", 60_000, async () => must(await db().rpc("hl_admin_economics", { p_weeks: 8 }))), getPiRate()]);
  return ok({ ...(data as object), usdPerPi: rate.usdPerPi, rateSource: rate.source });
});
