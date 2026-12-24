import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { refundCredit } from "@/server/credits";
import { OPEN_OR_CLIENT_CLOSED, reconcileOne } from "@/server/purchases";
import { requireCron } from "@/server/cron-auth";

export const maxDuration = 120;

/** Daily housekeeping (Vercel Cron). Secured with CRON_SECRET: Vercel sends it as a Bearer token. */
export const GET = route(async (req) => {
  requireCron(req);
  const now = Date.now();
  const out = { reconciled: 0, expiredPurchases: 0, cacheDeleted: 0, limitsDeleted: 0, refundedHung: 0, statsDeleted: 0 };

  // 1. finish stuck payments
  const stuck = must(
    await db().from("hl_purchases").select("id,username,pi_payment_id").or(OPEN_OR_CLIENT_CLOSED).not("pi_payment_id", "is", null).gte("created_at", new Date(now - 7 * 86400_000).toISOString()).limit(100),
  ) as { id: string; username: string; pi_payment_id: string }[];
  for (const p of stuck) {
    try {
      const prof = must(await db().from("hl_profiles").select("pi_uid").eq("username", p.username).maybeSingle()) as { pi_uid: string } | null;
      if (prof && (await reconcileOne({ username: p.username, uid: prof.pi_uid }, p.id, p.pi_payment_id)) === "completed") out.reconciled++;
    } catch (e) { console.error("[cron] reconcile", p.id, e instanceof Error ? e.message : e); }
  }
  // 2. quotes older than a day that never got a payment id are dead
  const dead = must(await db().from("hl_purchases").update({ status: "cancelled", fail_reason: "expired" }).eq("status", "pending").is("pi_payment_id", null).lt("created_at", new Date(now - 86400_000).toISOString()).select("id")) as { id: string }[];
  out.expiredPurchases = dead.length;
  // 2b. AI requests left "pending" (function killed mid-call): give the credit back
  const hung = must(await db().from("hl_ai_requests").select("id").eq("status", "pending").lt("created_at", new Date(now - 5 * 60_000).toISOString()).limit(200)) as { id: string }[];
  for (const h of hung) { try { await refundCredit(h.id); out.refundedHung++; } catch (e) { console.error("[cron] refund", h.id, e instanceof Error ? e.message : e); } }
  // 3. caches
  const cache = must(await db().from("hl_ai_cache").delete().lt("created_at", new Date(now - 30 * 86400_000).toISOString()).select("key")) as { key: string }[];
  out.cacheDeleted = cache.length;
  const lim = must(await db().from("hl_rate_limits").delete().lt("window_start", new Date(now - 86400_000).toISOString()).select("key")) as { key: string }[];
  out.limitsDeleted = lim.length;
  // 4. monitoring data older than 14 days (user activity days are kept: they are small and feed the retention numbers)
  const cut = new Date(now - 14 * 86400_000).toISOString();
  const st = must(await db().from("hl_api_stats").delete().lt("hour", cut).select("route")) as unknown[];
  const er = must(await db().from("hl_api_errors").delete().lt("last_at", cut).select("key")) as unknown[];
  const ce = must(await db().from("hl_api_client_errors").delete().lt("last_at", cut).select("key")) as unknown[];
  must(await db().from("hl_ai_reports").delete().lt("created_at", new Date(now - 60 * 86400_000).toISOString()));
  must(await db().from("hl_cheers").delete().lt("created_at", new Date(now - 30 * 86400_000).toISOString()));
  must(await db().from("hl_payment_events").delete().lt("created_at", new Date(now - 90 * 86400_000).toISOString()));
  // per-day keys of one-off notices (streak nudge, friend turn / nudge, cheers) are only needed for a couple of weeks
  for (const like of ["once:risk_%", "once:duo_turn_%", "once:duo_nudge_%", "once:cheer_%"]) must(await db().from("hl_notif_log").delete().like("kind", like).lt("sent_at", new Date(now - 14 * 86400_000).toISOString()));
  const nl = must(await db().from("hl_notif_log").delete().lt("sent_at", new Date(now - 45 * 86400_000).toISOString()).not("kind", "like", "once:%").select("id")) as unknown[];
  out.statsDeleted = st.length + er.length + ce.length + nl.length;
  return ok(out);
});
