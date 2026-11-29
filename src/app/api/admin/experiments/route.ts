import { db, must } from "@/server/supabase";
import { ok, readJson, route, E } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { audit } from "@/server/audit";
import { invalidateExperiments } from "@/server/experiments";

/** Experiments with, per group, how many people were assigned and how many came back on day 1 and day 7 after being assigned. */
export const GET = route(async (req) => { await requireAdmin(req); return ok({ experiments: must(await db().rpc("hl_admin_experiments")) }); });

/** Start / stop an experiment and set the share of people who get the feature (the rest are the control group). */
export const POST = route(async (req) => {
  const a = await requireAdmin(req);
  const { key, enabled, test_pct } = await readJson<{ key?: string; enabled?: boolean; test_pct?: number }>(req);
  if (!key || typeof enabled !== "boolean" || typeof test_pct !== "number" || !Number.isInteger(test_pct) || test_pct < 0 || test_pct > 100) throw E.bad();
  const upd = must(await db().from("hl_experiments").update({ enabled, test_pct }).eq("key", key).select("key")) as unknown[];
  if (!upd.length) throw E.notFound();
  invalidateExperiments();
  await audit(a.username, "experiment.set", key, { enabled, test_pct });
  return ok({ ok: true });
});
