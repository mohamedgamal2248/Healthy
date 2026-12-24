import { db, must } from "@/server/supabase";
import { ok, route } from "@/server/http";
import { requireAdmin } from "@/server/auth";

/** Payments of the last 30 days by outcome, and the reasons the unfinished ones gave (grouped; no usernames). */
export const GET = route(async (req) => {
  await requireAdmin(req);
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [purchases, events] = await Promise.all([
    db().from("hl_purchases").select("username,item_key,status").gte("created_at", since).limit(5000),
    db().from("hl_payment_events").select("stage,message,platform,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(2000),
  ]);
  const rows = must(purchases) as { username: string; item_key: string; status: string }[];
  const status: Record<string, number> = {};
  for (const r of rows) status[r.status] = (status[r.status] ?? 0) + 1;
  const by = new Map<string, { stage: string; message: string; n: number; last: string; platforms: string[] }>();
  for (const e of must(events) as { stage: string; message: string | null; platform: string | null; created_at: string }[]) {
    const k = `${e.stage}|${e.message ?? ""}`;
    const cur = by.get(k) ?? { stage: e.stage, message: e.message ?? "", n: 0, last: e.created_at, platforms: [] };
    cur.n++;
    if (e.platform && cur.platforms.length < 4 && !cur.platforms.includes(e.platform)) cur.platforms.push(e.platform);
    by.set(k, cur);
  }
  return ok({ attempts: rows.length, people: new Set(rows.map((r) => r.username)).size, status, reasons: [...by.values()].sort((x, y) => y.n - x.n).slice(0, 20) });
});
