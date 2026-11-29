import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { memo } from "@/server/memo";

/** Owner-only "today at a glance": the last 24 h against the 24 h before, in one database call (cached 30 s). */
export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await memo("admin-today", 30_000, async () => must(await db().rpc("hl_admin_today"))));
});
