import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { memo } from "@/server/memo";

/** Sent / opened per notification type and the reminder open rate by hour (UTC). */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const days = Math.min(60, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 14));
  return ok(await memo(`admin-notif:${days}`, 60_000, async () => must(await db().rpc("hl_admin_notif_perf", { p_days: days }))));
});
