import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { memo } from "@/server/memo";

/** After the 7-day challenge: how many saw the next-week plan, chose it, and really did a challenge in that week. */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const days = Math.min(365, Math.max(7, Number(new URL(req.url).searchParams.get("days")) || 90));
  return ok(await memo(`admin-next-week:${days}`, 60_000, async () => must(await db().rpc("hl_admin_next_week", { p_days: days }))));
});
