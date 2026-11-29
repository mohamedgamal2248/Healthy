import { randomBytes } from "node:crypto";
import { db, must } from "./supabase";
import { E } from "./http";
import type { Auth } from "./auth";
import { addDays } from "@/lib/dates";
import { sharedStreak } from "@/lib/duo-streak";
import { duoNudgeText, duoTurnText } from "@/lib/reminder";
import { notifyEvent } from "./events";

export const DUO_DAYS = 7;
const INVITE_VALID_DAYS = 7;
const MAX_OPEN_PER_WEEK = 3;

type Duo = { id: string; code: string; inviter: string; invitee: string | null; start_date: string; created_at: string };

/** 10 characters from an unambiguous alphabet: unguessable enough for a 7-day invite, easy to read out. */
const newCode = () => Array.from(randomBytes(10), (b) => "23456789ABCDEFGHJKMNPQRSTUVWXYZ"[b % 31]).join("");

export async function createDuo(a: Auth): Promise<{ code: string }> {
  const since = new Date(Date.now() - 7 * 86400_000).toISOString();
  const open = (await db().from("hl_duos").select("id", { count: "exact", head: true }).eq("inviter", a.username).gte("created_at", since)).count ?? 0;
  if (open >= MAX_OPEN_PER_WEEK) throw E.bad("وصلت للحد الأسبوعي من دعوات التحدي.", "You reached this week's limit of challenge invites.");
  const code = newCode();
  must(await db().from("hl_duos").insert({ code, inviter: a.username, start_date: a.today }));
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
  const upd = must(await db().from("hl_duos").update({ invitee: a.username, start_date: a.today }).eq("id", d.id).is("invitee", null).select("id")) as { id: string }[];
  if (!upd.length) throw E.bad("هذه الدعوة استُخدمت بالفعل.", "This invite was already used.");
  return { joined: true };
}

async function doneDates(username: string, from: string, to: string): Promise<Set<string>> {
  const rows = must(await db().from("hl_user_challenges").select("date").eq("username", username).eq("status", "completed").gte("date", from).lte("date", to)) as { date: string }[];
  return new Set(rows.map((r) => r.date));
}

/** My duos from the last two weeks with both sides' day counts, the shared streak and today's status (names and counts only: no health data). */
export async function listDuos(a: Auth) {
  const since = new Date(Date.now() - 14 * 86400_000).toISOString();
  const rows = must(await db().from("hl_duos").select("*").or(`inviter.eq.${a.username},invitee.eq.${a.username}`).gte("created_at", since).order("created_at", { ascending: false }).limit(10)) as Duo[];
  const out = [];
  for (const d of rows) {
    const partner = d.inviter === a.username ? d.invitee : d.inviter;
    const end = addDays(d.start_date, DUO_DAYS - 1);
    const to = a.today < end ? a.today : end;
    const [mine, theirs] = await Promise.all([doneDates(a.username, d.start_date, to), partner ? doneDates(partner, d.start_date, to) : Promise.resolve(new Set<string>())]);
    const sh = partner ? sharedStreak(d.start_date, to, a.today, mine, theirs) : { streak: 0, graceUsed: false };
    const ageDays = Math.floor((Date.now() - new Date(d.created_at).getTime()) / 86400_000);
    out.push({
      id: d.id, code: partner ? undefined : d.code, partner, startDate: d.start_date, endDate: end, finished: a.today > end, mine: mine.size, theirs: theirs.size, total: DUO_DAYS,
      sharedStreak: sh.streak, graceUsed: sh.graceUsed, meDoneToday: mine.has(a.today), partnerDoneToday: theirs.has(a.today),
      expiresInDays: partner ? null : Math.max(0, INVITE_VALID_DAYS - ageDays),
    });
  }
  return out;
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
