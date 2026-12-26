"use client";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { INVITE_MAX_FRIENDS, inviteUrl, readInviteCode } from "@/config/invite";
import { useApp, type Lang } from "./AppProvider";
import { Icon } from "./Icon";
import { Spinner } from "./ui";
import { useInvite } from "./useInvite";

export type Duo = {
  id: string; code?: string; partner: string | null; startDate: string; endDate: string; finished: boolean; mine: number; theirs: number; total: number;
  sharedStreak: number; graceUsed: boolean; meDoneToday: boolean; partnerDoneToday: boolean; expiresInDays: number | null; autoRenew: boolean; week: number;
};

/** "23 - 29 Nov" in the reader's language, never reversed by text direction. */
const range = (a: string, b: string, lang: Lang) => {
  const f = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString({ ar: "ar-EG", en: "en-GB", zh: "zh-CN" }[lang], { day: "numeric", month: "short", timeZone: "UTC" });
  return `${f(a)} – ${f(b)}`;
};

/** 7-day challenge with a friend: invite by link, see each other's days, build a shared streak, cheer and nudge. */
export function DuoSection({ duos, reload, cheered, onCheer }: { duos: Duo[]; reload: () => void; cheered: string[]; onCheer: (to: string) => Promise<void> }) {
  const { tr, lang, toast, errMsg } = useApp();
  const { invite, share, copy, busy } = useInvite(reload);
  const [typed, setTyped] = useState("");
  const [joining, setJoining] = useState(false);
  const [nudged, setNudged] = useState<string[]>([]);
  const join = async () => {
    const code = readInviteCode(typed);
    if (!code) { toast(tr("رمز الدعوة غير صحيح.", "This invite code is not valid."), "err"); return; }
    setJoining(true);
    try { await api("/duo/join", { body: { code } }); setTyped(""); reload(); toast(tr("انضممت إلى تحدي صديقك لمدة 7 أيام", "You joined your friend's 7-day challenge"), "ok"); }
    catch (e) { toast(errMsg(e), "err"); } finally { setJoining(false); }
  };
  const toggleRenew = async (id: string, enabled: boolean) => {
    try { await api("/duo/renew", { body: { id, enabled } }); reload(); toast(enabled ? tr("التجديد التلقائي مفعّل", "Auto-renew is on") : tr("تم إيقاف التجديد التلقائي", "Auto-renew is off"), "ok"); }
    catch (e) { toast(errMsg(e), "err"); }
  };
  const nudge = async (id: string) => {
    try { await api("/duo/nudge", { body: { id } }); setNudged((n) => [...n, id]); toast(tr("وصل تذكيرك لصديقك", "Your friend got the reminder"), "ok"); }
    catch (e) { toast(errMsg(e), "err"); }
  };

  const pending = duos.filter((d) => !d.partner);
  const latestPending = pending[0];
  const paired = duos.filter((d) => d.partner);

  return (
    <section className="card space-y-3">
      <h2 className="h2">{tr("تحدي مع صديق", "Challenge a friend")}</h2>
      <p className="muted">{tr("٧ أيام، كلاكما يُنجز تحديًا يوميًا. تبنيان سلسلة مشتركة وتشوفان تقدّم بعض.", "7 days, you both do a daily challenge. Build a shared streak and see each other's progress.")}</p>

      {paired.map((d, i) => {
        const isCheered = cheered.includes(d.partner!);
        const yourTurn = !d.finished && d.partnerDoneToday && !d.meDoneToday;
        return (
          <div key={d.id} style={{ ["--i" as string]: i }} className="fade-up space-y-3 rounded-2xl bg-brand-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate font-extrabold"><bdi dir="ltr">@{d.partner}</bdi></p>
              <span className="shrink-0 text-xs font-bold text-ink-soft">{d.finished ? tr("انتهى", "Finished") : range(d.startDate, d.endDate, lang)}</span>
            </div>
            {[[tr("أنت", "You"), d.mine], [tr("صديقك", "Friend"), d.theirs]].map(([l, n]) => (
              <div key={l as string}>
                <div className="flex justify-between text-sm font-bold"><span>{l}</span><span className="tabular-nums">{n as number}/{d.total}</span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-card"><div className="bar-grow h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, ((n as number) / d.total) * 100)}%` }} /></div>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${d.sharedStreak > 0 ? "bg-sun-100 text-sun-600" : "bg-card text-ink-soft"}`}><Icon name="flame" size={14} />{tr(`سلسلتكما: ${d.sharedStreak}`, `Shared streak: ${d.sharedStreak}`)}</span>
              {d.week > 1 && <span className="rounded-full bg-card px-2.5 py-1 text-ink-soft">{tr(`الأسبوع ${d.week}`, `Week ${d.week}`)}</span>}
              {!d.finished && <span className="rounded-full bg-card px-2.5 py-1 text-ink-soft">{d.graceUsed ? tr("حماية اليوم استُخدمت", "Grace day used") : tr("حماية يوم متاحة", "1 grace day available")}</span>}
            </div>
            {yourTurn && (
              <Link href="/today" className="flex items-center justify-between gap-2 rounded-xl bg-sun-500 px-3 py-2.5 text-sm font-extrabold text-white">
                <span><bdi dir="ltr">@{d.partner}</bdi> {tr("أنجز اليوم. دورك!", "finished today. Your turn!")}</span><Icon name={tr("arrowL", "arrowR")} size={16} />
              </Link>
            )}
            {!d.finished && (
              <button type="button" role="switch" aria-checked={d.autoRenew} onClick={() => toggleRenew(d.id, !d.autoRenew)} className="flex w-full items-center justify-between gap-2 rounded-xl bg-card px-3 py-2 text-xs font-extrabold">
                <span>{tr("تجديد التحدي تلقائيًا كل أسبوع", "Renew the challenge automatically each week")}</span>
                <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${d.autoRenew ? "bg-brand-600" : "bg-line"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-card shadow transition-all ${d.autoRenew ? "start-[1.125rem]" : "start-0.5"}`} /></span>
              </button>
            )}
            {!d.finished && (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-soft btn-sm" disabled={isCheered} onClick={() => onCheer(d.partner!)}><Icon name="flame" size={16} />{isCheered ? tr("تم التشجيع", "Cheered") : tr("شجّعه", "Cheer")}</button>
                <button className="btn-soft btn-sm" disabled={d.partnerDoneToday || nudged.includes(d.id)} onClick={() => nudge(d.id)}><Icon name="bell" size={16} />{d.partnerDoneToday ? tr("أنجز اليوم", "Done today") : nudged.includes(d.id) ? tr("تم التذكير", "Reminded") : tr("ذكّره", "Remind")}</button>
              </div>
            )}
          </div>
        );
      })}

      {latestPending && (
        <div className="fade-up space-y-2 rounded-2xl border border-dashed border-brand-300 bg-brand-50/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-extrabold">{tr("في انتظار صديقك…", "Waiting for your friend…")}</p>
            {latestPending.expiresInDays !== null && <span className="text-xs font-bold text-ink-soft">{tr(`تنتهي خلال ${latestPending.expiresInDays} ${latestPending.expiresInDays > 10 ? "يومًا" : "أيام"}`, `Expires in ${latestPending.expiresInDays} days`)}</span>}
          </div>
          {latestPending.code && (
            <>
              <p dir="ltr" className="select-all break-all rounded-xl bg-card px-3 py-2 text-center text-sm font-bold">{inviteUrl(latestPending.code)}</p>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-soft btn-sm" onClick={() => copy(latestPending.code!)}><Icon name="copy" size={16} />{tr("انسخ الرابط", "Copy link")}</button>
                <button className="btn-primary btn-sm" onClick={() => share(latestPending.code!)}><Icon name="share" size={16} />{tr("شارك", "Share")}</button>
              </div>
              <p className="muted">{tr(`الرابط نفسه يصلح لحتى ${INVITE_MAX_FRIENDS} أصدقاء.`, `The same link works for up to ${INVITE_MAX_FRIENDS} friends.`)}</p>
            </>
          )}
        </div>
      )}

      {!latestPending && (
        <button className="btn-primary w-full" onClick={invite} disabled={busy}>{busy ? <Spinner size={18} /> : <Icon name="users" size={18} />}{paired.length ? tr("دعوة صديق آخر", "Invite another friend") : tr("ادعُ صديقًا لتحدي ٧ أيام", "Invite a friend to a 7-day challenge")}</button>
      )}
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 text-sm font-extrabold text-brand-700 [&::-webkit-details-marker]:hidden">{tr("وصلتك دعوة؟ اكتب الرمز", "Got an invite? Enter the code")}<Icon name="chevronD" size={16} className="transition group-open:rotate-180" /></summary>
        <form className="mt-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); void join(); }}>
          <input className="field min-w-0 flex-1" dir="ltr" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="ABCDE23456" aria-label={tr("رمز الدعوة أو رابطها", "Invite code or link")} autoCapitalize="characters" autoComplete="off" />
          <button className="btn-primary shrink-0" disabled={joining || !typed.trim()}>{joining ? <Spinner size={18} /> : null}{tr("انضم", "Join")}</button>
        </form>
      </details>
    </section>
  );
}
