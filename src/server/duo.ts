import { randomBytes } from "node:crypto";
import { db, must } from "./supabase";
import { E } from "./http";
import type { Auth } from "./auth";
import { addDays, dayNumber } from "@/lib/dates";
import { sharedStreak } from "@/lib/duo-streak";
import { duoNudgeText, duoRenewText, duoTurnText } from "@/lib/reminder";
import { notifyEvent } from "./events";

export const DUO_DAYS = 7;
const INVITE_VALID_DAYS = 7;
const MAX_OPEN_PER_WEEK = 3;

type Duo = { id: string; code: string; inviter: string; invitee: string | null; start_date: string; created_at: string; chain_start: string | null; auto_renew: boolean; renewed_from: string | null };

/** 10 characters from an unambiguous alphabet: unguessable enough for a 7-day invite, easy to read out. */
const newCode = () => Array.from(randomBytes(10), (b) => "23456789ABCDEFGHJKMNPQRSTUVWXYZ"[b % 31]).join("");

export async function createDuo(a: Auth): Promise<{ code: string }> {
  const since = new Date(Date.now() - 7 * 86400_000).toISOString();
  const open = (await db().from("hl_duos").select("id", { count: "exact", head: true }).eq("inviter", a.username).is("renewed_from", null).gte("created_at", since)).count ?? 0;
  if (open >= MAX_OPEN_PER_WEEK) throw E.bad("وصلت للحد الأسبوعي من دعوات التحدي.", "You reached this week's limit of challenge invites.");
  const code = newCode();
  must(await db().from("hl_duos").insert({ code, inviter: a.username, start_date: a.today, chain_start: a.today }));
  return { code };
}

export async function joinDuo(a: Auth, rawCode: string): Promise<{ joined: boolean }> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{6,24}$/.test(code)) throw E.bad();
  const d = must(await db().from("hl_duos").select("*").eq("code", code).maybeSingle()) as Duo | null;
  if (!d || Date.now() - new Date(d.created_at).getTime() > INVITE_VALID_DAYS * 86400_000) throw E.notFound();
  if (d.inviter === a.username) throw E.bad("لا يمكنك قبول دعوتك أنت.", "You can't accept your own invite.");
  if (d.invitee === a.username) return { joined: true };
  if (d.invitee) throw E.bad("هذه الدعوة استُخدمت بالفعل.", "This invite was already used.");
  // The challenge starts when the friend accepts, so both begin on the same day.
  const upd = must(await db().from("hl_duos").update({ invitee: a.username, start_date: a.today, chain_start: a.today }).eq("id", d.id).is("invitee", null).select("id")) as { id: string }[];
  if (!upd.length) throw E.bad("هذه الدعوة استُخدمت بالفعل.", "This invite was already used.");
  return { joined: true };
}

async function doneDates(username: string, from: string, to: string): Promise<Set<string>> {
  const rows = must(await db().from("hl_user_challenges").select("date").eq("username", username).eq("status", "completed").gte("date", from).lte("date", to)) as { date: string }[];
  return new Set(rows.map((r) => r.date));
}

/**
 * Duos that finished with BOTH friends taking part renew themselves for another week (one successor each, enforced by a unique
 * index), so the shared streak carries on. Done lazily when either friend opens the page. Returns true when something was created.
 */
async function renewFinished(a: Auth, rows: Duo[]): Promise<boolean> {
  const finished = rows.filter((d) => d.invitee && d.auto_renew && addDays(d.start_date, DUO_DAYS - 1) < a.today);
  if (!finished.length) return false;
  const have = new Set((must(await db().from("hl_duos").select("renewed_from").in("renewed_from", finished.map((d) => d.id))) as { renewed_from: string }[]).map((r) => r.renewed_from));
  let created = false;
  for (const d of finished) {
    if (have.has(d.id)) continue;
    let cur = d;
    for (let i = 0; i < 4; i++) {
      const end = addDays(cur.start_date, DUO_DAYS - 1);
      if (end >= a.today) break;
      const [x, y] = await Promise.all([doneDates(cur.inviter, cur.start_date, end), doneDates(cur.invitee!, cur.start_date, end)]);
      if (!x.size || !y.size) break; // one of them did not take part: the pair is not renewed
      const ins = await db().from("hl_duos").insert({ code: newCode(), inviter: cur.inviter, invitee: cur.invitee, start_date: addDays(end, 1), chain_start: cur.chain_start ?? cur.start_date, renewed_from: cur.id }).select("*").single();
      if (ins.error || !ins.data) break; // the other friend renewed it first
      created = true;
      const nd = ins.data as Duo;
      const week = Math.floor((dayNumber(nd.start_date) - dayNumber(nd.chain_start ?? nd.start_date)) / DUO_DAYS) + 1;
      await Promise.all([[cur.inviter, cur.invitee!], [cur.invitee!, cur.inviter]].map(([to, other]) => notifyEvent(to, `duo_renew_${nd.id}`, (lang) => duoRenewText({ partner: `@${other}`, week, lang }), "/community")));
      cur = nd;
    }
  }
  return created;
}

/** My duos from the last two weeks (renewed ones replaced by their newest week) with day counts, the shared streak and today's status. */
export async function listDuos(a: Auth) {
  const since = new Date(Date.now() - 14 * 86400_000).toISOString();
  const load = async () => must(await db().from("hl_duos").select("*").or(`inviter.eq.${a.username},invitee.eq.${a.username}`).gte("created_at", since).order("created_at", { ascending: false }).limit(10)) as Duo[];
  let rows = await load();
  if (await renewFinished(a, rows).catch(() => false)) rows = await load();
  const replaced = new Set(rows.filter((d) => d.renewed_from).map((d) => d.renewed_from as string));
  const out = [];
  for (const d of rows) {
    if (replaced.has(d.id)) continue; // an older week of the same pair
    const partner = d.inviter === a.username ? d.invitee : d.inviter;
    const end = addDays(d.start_date, DUO_DAYS - 1);
    const to = a.today < end ? a.today : end;
    const from = d.chain_start ?? d.start_date;
    const [mineAll, theirsAll] = await Promise.all([doneDates(a.username, from, to), partner ? doneDates(partner, from, to) : Promise.resolve(new Set<string>())]);
    const week = [...mineAll].filter((x) => x >= d.start_date);
    const weekT = [...theirsAll].filter((x) => x >= d.start_date);
    const sh = partner ? sharedStreak(from, to, a.today, mineAll, theirsAll) : { streak: 0, graceUsed: false };
    const ageDays = Math.floor((Date.now() - new Date(d.created_at).getTime()) / 86400_000);
    out.push({
      id: d.id, code: partner ? undefined : d.code, partner, startDate: d.start_date, endDate: end, finished: a.today > end, mine: week.length, theirs: weekT.length, total: DUO_DAYS,
      sharedStreak: sh.streak, graceUsed: sh.graceUsed, meDoneToday: mineAll.has(a.today), partnerDoneToday: theirsAll.has(a.today),
      expiresInDays: partner ? null : Math.max(0, INVITE_VALID_DAYS - ageDays),
      autoRenew: d.auto_renew, week: Math.floor((dayNumber(d.start_date) - dayNumber(from)) / DUO_DAYS) + 1,
    });
  }
  return out;
}

/** Turn the automatic weekly renewal of a duo on or off (either friend can). */
export async function setAutoRenew(a: Auth, duoId: string, enabled: boolean): Promise<void> {
  const d = must(await db().from("hl_duos").select("inviter,invitee").eq("id", duoId).maybeSingle()) as { inviter: string; invitee: string | null } | null;
  if (!d || (d.inviter !== a.username && d.invitee !== a.username)) throw E.notFound();
  must(await db().from("hl_duos").update({ auto_renew: enabled }).eq("id", duoId));
}

/** The partner of one of MY active duos (null when it is not mine, has no partner yet or is over). */
async function activePartner(a: Auth, duoId: string): Promise<string | null> {
  const d = must(await db().from("hl_duos").select("*").eq("id", duoId).maybeSingle()) as Duo | null;
  if (!d || (d.inviter !== a.username && d.invitee !== a.username)) return null;
  const partner = d.inviter === a.username ? d.invitee : d.inviter;
  if (!partner || a.today > addDays(d.start_date, DUO_DAYS - 1)) return null;
  return partner;
}

/** One-tap friendly reminder to the partner (at most one per duo per day: the notice log is the claim). */
export async function nudgePartner(a: Auth, duoId: string): Promise<void> {
  const partner = await activePartner(a, duoId);
  if (!partner) throw E.notFound();
  const done = await doneDates(partner, a.today, a.today);
  if (done.has(a.today)) throw E.bad("صديقك أنجز تحدي اليوم بالفعل.", "Your friend already finished today's challenge.");
  await notifyEvent(partner, `duo_nudge_${duoId}_${a.today}`, (lang) => duoNudgeText({ partner: `@${a.username}`, lang }), "/today");
}

/** After a challenge is finished: tell each active duo partner who has not finished yet that it is their turn (once per duo per day). */
export async function notifyDuoPartners(a: Auth): Promise<void> {
  const rows = must(await db().from("hl_duos").select("*").or(`inviter.eq.${a.username},invitee.eq.${a.username}`).lte("start_date", a.today).gte("start_date", addDays(a.today, -(DUO_DAYS - 1))).limit(5)) as Duo[];
  for (const d of rows) {
    const partner = d.inviter === a.username ? d.invitee : d.inviter;
    if (!partner) continue;
    if ((await doneDates(partner, a.today, a.today)).has(a.today)) continue;
    await notifyEvent(partner, `duo_turn_${d.id}_${a.today}`, (lang) => duoTurnText({ partner: `@${a.username}`, lang }), "/today");
  }
}
