import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { forget, memo } from "@/server/memo";
import { flushTelemetry } from "@/server/telemetry";

/**
 * Owner-only site monitor: request counts, errors and slow requests per route (last 24 h), recent error messages, AI outcomes,
 * Pi revenue per day and database health. Reads small pre-aggregated tables, cached 20 s per instance.
 */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const fresh = new URL(req.url).searchParams.has("fresh");
  if (fresh) { forget("admin-monitor"); await flushTelemetry(); } // include this instance's latest counters
  return ok(await memo("admin-monitor", 20_000, async () => {
    const [monitor, client, reports] = await Promise.all([db().rpc("hl_admin_monitor"), db().rpc("hl_client_errors"), db().from("hl_ai_reports").select("id,created_at,username,kind,reason,text").order("created_at", { ascending: false }).limit(15)]);
    return { ...(must(monitor) as object), client_errors: must(client), reports: reports.error ? [] : reports.data };
  }));
});
