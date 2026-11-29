import { db, must } from "@/server/supabase";
import { ok, readJson, route, E } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { audit } from "@/server/audit";
import { getBalances } from "@/server/credits";
import { loadStreak } from "@/server/challenges";

const NAME = /^[A-Za-z0-9_.-]{1,40}$/;

/** Support view of one person: account facts, credits, recent AI requests and purchases. No health data (no weight, goal, food or conditions). */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const u = new URL(req.url).searchParams.get("u") ?? "";
  if (!NAME.test(u)) throw E.bad();
  const prof = must(await db().from("hl_profiles").select("username,created_at,country,language,kyc_verified,last_seen_at,notify_pi,notify_news,notify_events,reminder_hour,leaderboard_visible,deleted_at,timezone,menu_region").eq("username", u).maybeSingle());
  if (!prof) throw E.notFound();
  const [bal, ledger, ai, buys, sub, rep, st, badges, duos] = await Promise.all([
    getBalances(u),
    db().from("hl_credit_ledger").select("change,balance_kind,reason,created_at,related_request_id").eq("username", u).order("created_at", { ascending: false }).limit(12),
    db().from("hl_ai_requests").select("id,type,status,error,credit_cost,est_cost_usd,tokens_in,tokens_out,created_at").eq("username", u).order("created_at", { ascending: false }).limit(12),
    db().from("hl_purchases").select("kind,item_key,amount_pi,status,fail_reason,created_at").eq("username", u).order("created_at", { ascending: false }).limit(6),
    db().from("hl_subscriptions").select("expires_at").eq("username", u).maybeSingle(),
    db().from("hl_ai_reports").select("id", { count: "exact", head: true }).eq("username", u),
    loadStreak(u),
    db().from("hl_badges").select("badge_key", { count: "exact", head: true }).eq("username", u),
    db().from("hl_duos").select("id", { count: "exact", head: true }).or(`inviter.eq.${u},invitee.eq.${u}`),
  ]);
  return ok({
    profile: prof, balances: bal, ledger: must(ledger), ai: must(ai), purchases: must(buys), planExpiresAt: (must(sub) as { expires_at: string } | null)?.expires_at ?? null,
    reports: rep.count ?? 0, streak: st, badges: badges.count ?? 0, duos: duos.count ?? 0,
  });
});

/** Support actions: give back the credit of one AI request (once), or show / hide the person on the leaderboard. */
export const POST = route(async (req) => {
  const a = await requireAdmin(req);
  const { username, action, requestId } = await readJson<{ username?: string; action?: string; requestId?: string }>(req);
  if (!username || !NAME.test(username)) throw E.bad();
  if (action === "refund") {
    if (!requestId || !/^[0-9a-f-]{36}$/i.test(requestId)) throw E.bad();
    const own = must(await db().from("hl_ai_requests").select("id").eq("id", requestId).eq("username", username).maybeSingle());
    if (!own) throw E.notFound();
    const done = must(await db().rpc("hl_refund_request", { p_request: requestId })) as boolean;
    await audit(a.username, "support.refund", username, { requestId, done });
    return ok({ refunded: done });
  }
  if (action === "hide_leaderboard" || action === "show_leaderboard") {
    must(await db().from("hl_profiles").update({ leaderboard_visible: action === "show_leaderboard" }).eq("username", username));
    await audit(a.username, `support.${action}`, username);
    return ok({ ok: true });
  }
  throw E.bad();
});
