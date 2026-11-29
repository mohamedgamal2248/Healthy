"use client";
import { PlusBadge, sinceLabel } from "@/components/Plus";
import { useState } from "react";
import { api } from "@/lib/api";
import { PINET_URL } from "@/config/pi";
import { useGet } from "@/lib/useGet";
import { useApp } from "@/components/AppProvider";
import { EmptyState, Gate, Notice, PageHeader, PageSkeleton, Spinner, Tabs, VerifiedBadge } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { DuoSection, type Duo } from "@/components/DuoSection";
import { addDays, dayNumber, hash } from "@/lib/dates";

type Pub = {
  group: { title_ar: string; title_en: string; week_start: string };
  board: Row[];
  topRecipes: PR[]; latestRecipes: PR[]; monthBoard: Row[]; teams: { key: string; ar: string; en: string; members: number; days: number }[]; stats: { members: number; checkedToday: number };
  examples?: { id: string; name_ar: string; name_en: string; calories: number; protein_g: number; time_min: number }[];
};
type Mine = { joined: boolean; myDays: number; checkedToday: boolean; hidden: boolean; myTeam: string; likedIds: string[]; savedIds: string[]; cheeredToday: string[]; cheersIn: { from: string; at: string }[] };
type PR = { id: string; title: string; author: string; calories?: number; protein?: number; likes: number; saves: number };
/** Below this many members, counts and ranks are hidden: they say little and make a new group look empty. */
const SMALL_GROUP = 5;
type Row = { rank: number; username: string; days: number; streak: number; plus?: boolean; since?: string };
type Week = { weekStart: string; weekEnd: string; title_ar: string; title_en: string; groupDays: number; challengeDays: number; team: string; teamWon: boolean | null; cheers: number };
const teamKeyOf = (u: string) => (["olive", "gold"] as const)[hash(u) % 2];
type R = PR & { liked: boolean; saved: boolean };

function Inner() {
  const { tr, lang, me, toast, errMsg } = useApp();
  // Public part: same for everyone, served from the CDN. Private part: my participation, likes and saves.
  const { data: pub, reload: reloadPub } = useGet<Pub>("/public/community", (e) => toast(errMsg(e), "err"), { anon: true });
  const { data: mine, reload: load } = useGet<Mine>("/community/me", (e) => toast(errMsg(e), "err"));
  const { data: duoData, reload: reloadDuos } = useGet<{ duos: Duo[] }>("/duo", (e) => toast(errMsg(e), "err"));
  const { data: hist } = useGet<{ weeks: Week[] }>("/community/history", () => undefined);
  const [cheeredNow, setCheeredNow] = useState<string[]>([]);
  // Likes / saves change immediately on screen; the cached public counters catch up within a minute.
  const [ov, setOv] = useState<Record<string, { liked?: boolean; likes?: number; saved?: boolean; saves?: number }>>({});
  const [busy, setBusy] = useState(false);
  const [btab, setBtab] = useState<"week" | "month">("week");
  const [ctab, setCtab] = useState<"challenge" | "board" | "recipes">("challenge");
  if (!pub || !mine) return <PageSkeleton />;
  const withMine = (r: PR): R => ({ ...r, liked: mine.likedIds.includes(r.id), saved: mine.savedIds.includes(r.id), ...ov[r.id] });
  const d = { ...pub, ...mine, topRecipes: pub.topRecipes.map(withMine), latestRecipes: pub.latestRecipes.map(withMine) };
  const act = async (path: string) => { setBusy(true); try { await api(path, { body: {} }); await Promise.all([load(), reloadPub()]); } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); } };
  const like = async (id: string) => { try { const r = await api<{ liked: boolean; likes: number }>(`/recipes/${id}/like`, { body: {} }); setOv((o) => ({ ...o, [id]: { ...o[id], liked: r.liked, likes: r.likes } })); } catch (e) { toast(errMsg(e), "err"); } };
  const save = async (id: string) => { try { const r = await api<{ favourite: boolean }>("/favourites", { body: { type: "recipe", id } }); const base = [...d.topRecipes, ...d.latestRecipes].find((x) => x.id === id); setOv((o) => ({ ...o, [id]: { ...o[id], saved: r.favourite, saves: Math.max(0, (base?.saves ?? 0) + (r.favourite === !!base?.saved ? 0 : r.favourite ? 1 : -1)) } })); } catch (e) { toast(errMsg(e), "err"); } };
  const invite = async () => {
    const url = `${PINET_URL}/?ref=${encodeURIComponent(me?.profile.username ?? "")}`;
    const text = tr(`انضم لتحدي الأسبوع معايا على Healthy: ${lang === "ar" ? d.group.title_ar : d.group.title_en}`, `Join this week's challenge with me on Healthy: ${d.group.title_en}`);
    try {
      if (navigator.share) await navigator.share({ title: "Healthy", text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); toast(tr("تم نسخ رابط الدعوة", "Invite link copied"), "ok"); }
    } catch { /* cancelled */ }
  };
  const cheer = async (to: string) => {
    try { await api("/community/cheer", { body: { to } }); setCheeredNow((c) => [...c, to]); toast(tr("وصل تشجيعك", "Your cheer was sent"), "ok"); }
    catch (e) { toast(errMsg(e), "err"); }
  };
  const cheered = [...mine.cheeredToday, ...cheeredNow];
  const duos = duoData?.duos ?? [];
  // Today at a glance: friends who finished, cheers I received, and how many Pioneers checked in.
  const feed: { key: string; icon: string; node: React.ReactNode }[] = [];
  duos.filter((x) => x.partner && !x.finished && x.partnerDoneToday).forEach((x) => feed.push({ key: `p${x.id}`, icon: "check", node: <><bdi dir="ltr">@{x.partner}</bdi> {tr("أنجز تحدي اليوم", "finished today's challenge")}</> }));
  mine.cheersIn.forEach((c) => feed.push({ key: `c${c.from}${c.at}`, icon: "flame", node: <><bdi dir="ltr">@{c.from}</bdi> {tr("شجّعك", "cheered you on")}</> }));
  if (d.stats.members >= SMALL_GROUP && d.stats.checkedToday > 0) feed.push({ key: "g", icon: "users", node: <>{tr(`${d.stats.checkedToday} بايونير أنجزوا تحدي اليوم`, `${d.stats.checkedToday} Pioneers checked in today`)}</> });
  // Week countdown for the teams card (the group week runs seven days from its start date).
  const todayLocal = new Date().toISOString().slice(0, 10);
  const daysLeft = Math.max(0, dayNumber(addDays(d.group.week_start, 6)) - dayNumber(todayLocal) + 1);
  const myRank = d.board.find((r) => r.username === me?.profile.username)?.rank;
  const medal = ["bg-sun-400 text-white", "bg-slate-300 text-ink", "bg-amber-700/80 text-white"];

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-5">
      <PageHeader title={tr("المجتمع", "Community")} sub={tr("ترتيب وشارات فقط. لا رسوم ولا جوائز بعملة Pi.", "Ranking and badges only. No fees and no Pi prizes.")} />
      <Tabs label={tr("القسم", "Section")} value={ctab} onChange={setCtab} tabs={[["challenge", tr("التحدي", "Challenge")], ["board", tr("المتصدرون", "Leaderboard")], ["recipes", tr("الوصفات", "Recipes")]] as const} />
      {ctab === "challenge" && <>
      {feed.length > 0 && (
        <section className="fade-up card !p-3" aria-label={tr("نشاط اليوم", "Today's activity")}>
          <p className="mb-1.5 text-xs font-extrabold text-ink-soft">{tr("نشاط اليوم", "Today")}</p>
          <ul className="space-y-1.5">{feed.slice(0, 4).map((f, i) => (
            <li key={f.key} style={{ ["--i" as string]: i }} className="fade-up flex items-center gap-2.5 text-sm font-bold"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name={f.icon} size={15} /></span><span className="min-w-0">{f.node}</span></li>
          ))}</ul>
        </section>
      )}
      <section className="overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-sun-500 to-sun-600 p-5 text-white shadow-(--shadow-card)">
        <p className="flex items-center gap-2 text-sm font-extrabold text-sun-100"><Icon name="users" size={18} />{tr("تحدي الأسبوع الجماعي", "This week's group challenge")}</p>
        <h2 className="mt-1 text-2xl font-extrabold leading-snug">{lang === "ar" ? d.group.title_ar : d.group.title_en}</h2>
        <p className="mt-1 text-sm font-bold text-sun-100">{d.stats.members >= SMALL_GROUP ? <>{tr(`${d.stats.members} بايونير انضموا · ${d.stats.checkedToday} سجّلوا اليوم`, `${d.stats.members} pioneers joined · ${d.stats.checkedToday} checked in today`)}{myRank ? tr(` · ترتيبك ${myRank}`, ` · your rank ${myRank}`) : ""}</> : tr("تحدي الأسبوع لكل البايونيرز: انضم وادعُ أصحابك.", "This week's challenge for every Pioneer: join and invite your friends.")}</p>
        {d.joined ? (
          <div className="mt-4 flex items-center gap-3">
            <div className="flex-1"><div className="h-3 overflow-hidden rounded-full bg-white/30"><div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (d.myDays / 7) * 100)}%` }} /></div><p className="mt-1 text-sm font-bold">{d.myDays}/7 {tr("أيام", "days")}</p></div>
            {d.checkedToday
              ? <span className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-white px-4 font-extrabold text-sun-600"><Icon name="check" />{tr("تم اليوم", "Done today")}</span>
              : <button className="btn !bg-white !text-sun-600" disabled={busy} onClick={() => act("/community/checkin")}>{busy ? <Spinner size={18} /> : <Icon name="check" />}{tr("سجّل اليوم", "Check in today")}</button>}
          </div>
        ) : (
          <button className="btn mt-4 !bg-white !text-sun-600" disabled={busy} onClick={() => act("/community/join")}>{busy ? <Spinner size={18} /> : <Icon name="plus" />}{tr("انضم بضغطة واحدة", "Join with one tap")}</button>
        )}
        <button className="btn mt-3 w-full !border-2 !border-white/70 !bg-transparent !text-white" onClick={invite}><Icon name="share" size={18} />{tr("ادعُ أصحابك للتحدي", "Invite friends to the challenge")}</button>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-extrabold"><Icon name="bolt" size={14} />{tr("كل دعوة تكتمل: كريدت AI مجاني لك ولصديقك (حتى ٣)", "Each completed invite: a free AI credit for you and your friend (up to 3)")}</p>
      </section>
      <DuoSection duos={duos} reload={reloadDuos} cheered={cheered} onCheer={cheer} />
      {d.hidden && <Notice tone="info" icon="eyeOff">{tr("أنت مخفي من لوحة المتصدرين (من الملف الشخصي).", "You are hidden from the leaderboard (set in your profile).")}</Notice>}

      <section className="card !p-3.5">
        <div className="mb-2 flex items-center justify-between gap-2"><p className="text-sm font-extrabold text-ink-soft">{tr("الفريقان هذا الأسبوع", "Teams this week")}</p><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-extrabold text-ink-soft">{daysLeft > 0 ? tr(`ينتهي بعد ${daysLeft} أيام`, `Ends in ${daysLeft} days`) : tr("ينتهي اليوم", "Ends today")}</span></div>
        <div className="grid grid-cols-2 gap-3">
          {d.teams.map((t) => (
            <div key={t.key} className={`rounded-2xl p-3 text-center ${t.key === "olive" ? "bg-brand-50" : "bg-sun-50"} ${t.key === d.myTeam ? "ring-2 ring-ink/20" : ""}`}>
              <p className="font-extrabold">{lang === "ar" ? t.ar : t.en}{t.key === d.myTeam && <span className="ms-1 text-xs text-ink-soft">({tr("فريقك", "yours")})</span>}</p>
              <p className="text-2xl font-extrabold tabular-nums">{t.days}</p>
              <p className="muted">{tr(`يوم · ${t.members} عضو`, `days · ${t.members} members`)}</p>
            </div>
          ))}
        </div>
      </section>

      {(() => {
        const myTeamRow = d.teams.find((t) => t.key === d.myTeam);
        const teammates = d.board.filter((r) => teamKeyOf(r.username) === d.myTeam).slice(0, 5);
        if (!myTeamRow || !d.joined || myTeamRow.days === 0) return null;
        const share = Math.round((d.myDays / Math.max(1, myTeamRow.days)) * 100);
        const top = Math.max(1, ...teammates.map((r) => r.days));
        return (
          <section className="fade-up card space-y-3 !p-3.5">
            <div className="flex items-center justify-between gap-2"><p className="text-sm font-extrabold text-ink-soft">{tr("داخل فريقك", "Inside your team")}</p><span className="rounded-full bg-sun-50 px-2.5 py-1 text-xs font-extrabold text-sun-600">{tr(`مساهمتك ${d.myDays} يوم · ${share}%`, `Your share ${d.myDays} days · ${share}%`)}</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-brand-50" aria-label={tr("نصيبك من أيام الفريق", "Your share of team days")}><div className="bar-grow h-full rounded-full bg-sun-500" style={{ width: `${Math.min(100, share)}%` }} /></div>
            {teammates.length > 0 && (
              <ol className="space-y-1.5">{teammates.map((r, i) => (
                <li key={r.username} style={{ ["--i" as string]: i }} className={`fade-up relative flex items-center gap-2 overflow-hidden rounded-xl border border-line px-3 py-2 text-sm font-bold ${r.username === me?.profile.username ? "!border-brand-400" : ""}`}>
                  <span className="absolute inset-y-0 start-0 bg-brand-50" style={{ width: `${(r.days / top) * 100}%` }} aria-hidden />
                  <span className="relative w-5 text-xs tabular-nums text-ink-soft">{i + 1}</span>
                  <bdi dir="ltr" className="relative min-w-0 flex-1 truncate">@{r.username}</bdi>{r.plus && <span className="relative"><PlusBadge /></span>}
                  <span className="relative tabular-nums">{r.days} {tr("يوم", "d")}</span>
                  {r.username !== me?.profile.username && <button className="btn-ghost btn-sm relative !px-2" disabled={cheered.includes(r.username)} onClick={() => cheer(r.username)} aria-label={tr("شجّع", "Cheer")}><Icon name="flame" size={16} className={cheered.includes(r.username) ? "text-sun-500" : ""} /></button>}
                </li>
              ))}</ol>
            )}
            <p className="muted">{tr("يظهر هنا من يسمحون بظهورهم في الترتيب فقط.", "Only people who show themselves on the leaderboard appear here.")}</p>
          </section>
        );
      })()}

      {hist && hist.weeks.length > 0 && (
        <section className="fade-up card !p-3.5">
          <details>
            <summary className="flex cursor-pointer items-center justify-between gap-2"><span className="text-sm font-extrabold text-ink-soft">{tr("سجل أسابيعي", "My weekly record")}</span><span className="text-xs font-bold text-ink-soft">{tr(`آخر ${hist.weeks.length} أسابيع`, `Last ${hist.weeks.length} weeks`)}</span></summary>
            <ul className="mt-3 space-y-2">{hist.weeks.map((w, i) => (
              <li key={w.weekStart} style={{ ["--i" as string]: i }} className="fade-up rounded-2xl border border-line p-3">
                <div className="flex items-center justify-between gap-2"><p className="min-w-0 truncate text-sm font-extrabold">{lang === "ar" ? w.title_ar : w.title_en}</p><span className="shrink-0 text-xs font-bold text-ink-soft">{new Date(`${w.weekStart}T12:00:00Z`).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</span></div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-extrabold">
                  <span className={`rounded-full px-2.5 py-1 ${w.groupDays >= 7 ? "bg-sun-100 text-sun-600" : "bg-brand-50 text-ink-soft"}`}>{tr(`تحدي المجتمع ${w.groupDays}/٧`, `Community ${w.groupDays}/7`)}</span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-ink-soft">{tr(`تحدياتي ${w.challengeDays}`, `My challenges ${w.challengeDays}`)}</span>
                  {w.teamWon !== null && <span className={`rounded-full px-2.5 py-1 ${w.teamWon ? "bg-brand-100 text-brand-800" : "bg-canvas text-ink-soft"}`}>{w.teamWon ? tr("فريقك فاز", "Your team won") : tr("فريقك خسر", "Your team lost")}</span>}
                  {w.cheers > 0 && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-ink-soft">{tr(`تشجيعات ${w.cheers}`, `Cheers ${w.cheers}`)}</span>}
                </div>
              </li>
            ))}</ul>
          </details>
        </section>
      )}

      </>}

      {ctab === "board" && (
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="h2">{tr("المتصدرون من البايونيرز", "Pioneers leaderboard")}</h2>
          <div className="flex gap-1.5">{([["week", tr("الأسبوع", "Week")], ["month", tr("الشهر", "Month")]] as const).map(([k, l]) => (<button key={k} className="chip" aria-pressed={btab === k} onClick={() => setBtab(k)}>{l}</button>))}</div>
        </div>
        {(btab === "week" ? d.board : d.monthBoard).length === 0 ? <EmptyState icon="trophy" title={tr("كن أول المتصدرين", "Be the first on the board")} body={tr("انضم وسجّل يومك لتظهر هنا.", "Join and check in to appear here.")} /> : (
          <>
          {(btab === "week" ? d.board : d.monthBoard).length < 5 && <Notice tone="ok" icon="trophy">{tr("المجتمع لسه في أوله، وإنت من الأوائل. أي يوم تسجّله بيحطك في المقدمة، وادعُ أصحابك من تحدي الأسبوع.", "The community is just starting and you're among the first Pioneers. Every day you check in keeps you at the top; invite friends from the weekly challenge.")}</Notice>}
          <ol className="mt-3 space-y-2">{(btab === "week" ? d.board : d.monthBoard).map((r) => (
            <li key={r.username} className={`card flex items-center gap-3 !p-3 ${r.username === me?.profile.username ? "!border-brand-400 !bg-brand-50" : ""}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-extrabold tabular-nums ${medal[r.rank - 1] ?? "bg-canvas text-ink-soft"}`}>{r.rank}</span>
              <div className="min-w-0 flex-1"><p className="truncate font-extrabold"><bdi dir="ltr">@{r.username}</bdi></p><div className="mt-0.5 flex items-center gap-2"><VerifiedBadge small />{r.plus && <PlusBadge />}{r.plus && r.since && <span className="text-[11px] font-bold text-sun-600">{tr(`منذ ${sinceLabel(r.since, "ar")}`, `since ${sinceLabel(r.since, "en")}`)}</span>}{btab === "week" && <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-soft"><Icon name="flame" size={13} className="text-sun-500" />{r.streak}</span>}</div></div>
              <p className="text-end"><span className="block text-xl font-extrabold tabular-nums">{r.days}</span><span className="text-xs font-bold text-ink-soft">{tr("يوم", "days")}</span></p>
              {r.username !== me?.profile.username && <button className="btn-ghost btn-sm !px-2.5" disabled={cheered.includes(r.username)} onClick={() => cheer(r.username)} aria-label={tr("شجّع", "Cheer")}><Icon name="flame" size={18} className={cheered.includes(r.username) ? "text-sun-500" : ""} /></button>}
            </li>))}</ol>
          </>
        )}
      </section>

      )}

      {ctab === "recipes" && (
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="h2">{tr("وصفات المجتمع", "Community recipes")}</h2><span className="muted">{tr("من الأحدث إلى الأقدم", "Newest first")}</span>
        </div>
        {d.latestRecipes.length === 0 ? <EmptyState icon="chef" title={tr("لا وصفات بعد", "No recipes yet")} body={tr("ولّد وصفة من Healthy AI ثم اضغط «انشر في المجتمع» لتظهر هنا ويحفظها الآخرون.", "Generate a recipe with Healthy AI, then press Publish to community so others can like and save it.")} /> : (
          <ul className="space-y-2.5">{d.latestRecipes.map((r) => (
            <li key={r.id} className="card flex items-center gap-3 !p-3.5">
              <a href={`/r/${r.id}`} className="min-w-0 flex-1"><p className="truncate font-extrabold">{r.title}</p><p className="muted flex items-center gap-2"><bdi dir="ltr">@{r.author}</bdi><VerifiedBadge small /></p></a>
              <button className="btn-ghost btn-sm !px-2.5" onClick={() => like(r.id)} aria-pressed={r.liked} aria-label={tr("إعجاب", "Like")}><Icon name="heart" size={20} filled={r.liked} className={r.liked ? "text-rose-600" : ""} /><span className="tabular-nums">{r.likes}</span></button>
              <button className="btn-ghost btn-sm !px-2.5" onClick={() => save(r.id)} aria-pressed={r.saved} aria-label={tr("حفظ", "Save")}><Icon name="book" size={20} filled={r.saved} className={r.saved ? "text-brand-600" : ""} /><span className="tabular-nums">{r.saves}</span></button>
            </li>))}</ul>
        )}
        {d.latestRecipes.length < 3 && (d.examples?.length ?? 0) > 0 && (
          <div className="mt-5">
            <h3 className="mb-1 font-extrabold">{tr("أمثلة من فريق Healthy", "Examples from the Healthy team")}</h3>
            <p className="muted mb-3">{tr("دي وجبات من كتالوجنا (مش من مستخدمين). وصفاتك المنشورة هتظهر هنا مع الناس.", "These are meals from our catalogue, not from users. Recipes you publish will appear here with everyone else's.")}</p>
            <ul className="space-y-2.5">{d.examples!.map((m) => (
              <li key={m.id}><a href={`/meals/${m.id}`} className="card flex items-center gap-3 !p-3.5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Icon name="utensils" size={22} /></span><span className="min-w-0 flex-1"><span className="block truncate font-extrabold">{lang === "ar" ? m.name_ar : m.name_en}</span><span className="muted block">{m.calories} {tr("سعرة", "kcal")} · {m.protein_g} {tr("جم بروتين", "g protein")} · {m.time_min} {tr("د", "min")}</span></span><span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-extrabold text-brand-700">{tr("مثال", "Example")}</span></a></li>
            ))}</ul>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
export default function CommunityPage() { return <Gate needVerified><Inner /></Gate>; }
