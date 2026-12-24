import { db, must } from "./supabase";
import { PLUS_TRIAL_DAYS, TRIAL_CREDITS } from "@/config/pricing";

export type Balances = { plan: number; pack: number; trial: number; total: number; planExpiresAt: string | null; planActive: boolean; plusTrial: boolean; /** The running plan is the 7-day one (moving up to 30 days is allowed). */ planWeekly?: boolean };

/** Balances are derived from the append-only ledger (expired plan credits are settled first). */
export async function getBalances(username: string): Promise<Balances> {
  const rows = must(await db().rpc("hl_credit_balances", { p_user: username })) as { plan: number; pack: number; trial: number; plan_expires_at: string | null; plan_key?: string | null }[];
  return balancesFrom(rows?.[0] ?? null);
}
/** Shapes a hl_credit_balances row (also returned inside hl_today_bundle). */
export function balancesFrom(row: { plan: number; pack: number; trial: number; plan_expires_at: string | null; plan_key?: string | null } | null): Balances {
  const r = row ?? { plan: 0, pack: 0, trial: 0, plan_expires_at: null, plan_key: null };
  const exp = r.plan_expires_at;
  return { plan: r.plan, pack: r.pack, trial: r.trial, total: r.plan + r.pack + r.trial, planExpiresAt: exp, planActive: !!exp && new Date(exp).getTime() > Date.now(), plusTrial: !!exp && new Date(exp).getTime() > Date.now() && r.plan_key === "plus_trial", planWeekly: !!exp && new Date(exp).getTime() > Date.now() && r.plan_key === "plan_weekly" };
}

export async function hasActivePlan(username: string): Promise<boolean> {
  const row = must(await db().from("hl_subscriptions").select("expires_at").eq("username", username).maybeSingle()) as { expires_at: string } | null;
  return !!row && new Date(row.expires_at).getTime() > Date.now();
}

/** Atomic: one transaction with a per-user advisory lock. Returns the kind spent, or null if empty. */
export async function spendCredit(username: string, requestId: string): Promise<"plan" | "pack" | "trial" | null> {
  const kind = must(await db().rpc("hl_spend_credit", { p_user: username, p_request: requestId })) as "plan" | "pack" | "trial" | null;
  return kind ?? null;
}

export async function refundCredit(requestId: string): Promise<boolean> {
  return must(await db().rpc("hl_refund_request", { p_request: requestId })) as boolean;
}

/** Idempotent: a unique index guarantees the trial is granted exactly once per user. */
export async function grantTrial(username: string): Promise<boolean> {
  return must(await db().rpc("hl_grant_trial", { p_user: username, p_credits: TRIAL_CREDITS })) as boolean;
}

/** The paid plan (not the free trial) still running, or null. */
export async function paidPlanKey(username: string): Promise<string | null> {
  const row = must(await db().from("hl_subscriptions").select("expires_at,plan_key").eq("username", username).maybeSingle()) as { expires_at: string; plan_key: string } | null;
  return row && row.plan_key !== "plus_trial" && new Date(row.expires_at).getTime() > Date.now() ? row.plan_key : null;
}

/** Who among these people has Healthy Plus right now (paid or trial): for the small Plus badge in the community lists. */
export async function plusSet(names: string[]): Promise<Set<string>> {
  if (!names.length) return new Set();
  const rows = must(await db().from("hl_subscriptions").select("username").in("username", names).gt("expires_at", new Date().toISOString())) as { username: string }[];
  return new Set(rows.map((r) => r.username));
}

/** Once per account, only for someone who never had a plan: PLUS_TRIAL_DAYS days of Plus features, no credits. */
export async function grantPlusTrial(username: string): Promise<boolean> {
  return must(await db().rpc("hl_grant_plus_trial", { p_user: username, p_days: PLUS_TRIAL_DAYS })) as boolean;
}

/** Active Plus members among these people, with the date they first became members (first paid plan, else the trial start). */
export async function plusMembers(names: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!names.length) return out;
  const subs = must(await db().from("hl_subscriptions").select("username,started_at").in("username", names).gt("expires_at", new Date().toISOString())) as { username: string; started_at: string }[];
  if (!subs.length) return out;
  const who = subs.map((x) => x.username);
  const paid = must(await db().from("hl_purchases").select("username,completed_at").in("username", who).eq("kind", "plan").eq("status", "completed").not("completed_at", "is", null).order("completed_at").limit(1000)) as { username: string; completed_at: string }[];
  const first = new Map<string, string>();
  for (const r of paid) if (!first.has(r.username)) first.set(r.username, r.completed_at);
  for (const x of subs) out.set(x.username, first.get(x.username) ?? x.started_at);
  return out;
}
