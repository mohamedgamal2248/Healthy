import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { memo } from "@/server/memo";

/** Funnel for people who registered in the last N days: overall, by country and by source (invite or direct). */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 30));
  return ok(await memo(`admin-funnel:${days}`, 60_000, async () => must(await db().rpc("hl_admin_funnel", { p_days: days }))));
});
