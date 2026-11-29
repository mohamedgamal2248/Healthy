import { db, must } from "./supabase";
import { E } from "./http";
import { notifyEvent } from "./events";
import { cheerText } from "@/lib/reminder";
import type { Auth } from "./auth";

const MAX_PER_DAY = 10;

/** Cheers I sent today and the latest ones I received (names only). */
export async function cheerState(a: Auth) {
  const since = new Date(Date.now() - 3 * 86400_000).toISOString();
  const [out, inn] = await Promise.all([
    db().from("hl_cheers").select("to_user").eq("from_user", a.username).eq("day", a.today),
    db().from("hl_cheers").select("from_user,created_at").eq("to_user", a.username).gte("created_at", since).order("created_at", { ascending: false }).limit(5),
  ]);
  return {
    cheeredToday: (must(out) as { to_user: string }[]).map((r) => r.to_user),
    cheersIn: (must(inn) as { from_user: string; created_at: string }[]).map((r) => ({ from: r.from_user, at: r.created_at })),
  };
}

/** Encourage a friend (duo partner) or a visible Pioneer: one cheer per person per day, ten a day, and they get a notice. */
export async function sendCheer(a: Auth, to: string): Promise<void> {
  const name = to.trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9_.-]{1,40}$/.test(name) || name.toLowerCase() === a.username.toLowerCase()) throw E.bad();
  const p = must(await db().from("hl_profiles").select("username,kyc_verified,leaderboard_visible,deleted_at").eq("username", name).maybeSingle()) as { username: string; kyc_verified: boolean; leaderboard_visible: boolean; deleted_at: string | null } | null;
  if (!p || p.deleted_at) throw E.notFound();
  const partner = must(await db().from("hl_duos").select("id").or(`and(inviter.eq.${a.username},invitee.eq.${p.username}),and(inviter.eq.${p.username},invitee.eq.${a.username})`).limit(1)) as { id: string }[];
  if (!partner.length && !(p.kyc_verified && p.leaderboard_visible)) throw E.notFound();
  const sentToday = (await db().from("hl_cheers").select("to_user", { count: "exact", head: true }).eq("from_user", a.username).eq("day", a.today)).count ?? 0;
  if (sentToday >= MAX_PER_DAY) throw E.bad("وصلت للحد اليومي من التشجيعات.", "You reached today's limit of cheers.");
  // The primary key (sender, recipient, day) makes a second cheer to the same person the same day a no-op.
  const ins = await db().from("hl_cheers").insert({ from_user: a.username, to_user: p.username, day: a.today });
  if (ins.error) return;
  await notifyEvent(p.username, `cheer_${a.username}_${a.today}`, (lang) => cheerText({ from: `@${a.username}`, lang }), "/community");
}
