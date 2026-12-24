"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { Notice, Sheet, Spinner } from "./ui";
import { FOCUS_LABEL, type Focus } from "@/lib/next-week";

const rel = (iso: string | null | undefined, tr: (a: string, e: string) => string) => {
  if (!iso) return "-";
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return tr(`منذ ${m} د`, `${m} min ago`);
  const h = Math.round(m / 60);
  if (h < 48) return tr(`منذ ${h} ساعة`, `${h} h ago`);
  return tr(`منذ ${Math.round(h / 24)} يوم`, `${Math.round(h / 24)} d ago`);
};
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const money = (n: number) => `$${n.toFixed(n < 1 ? 4 : 2)}`;
const Loading = () => <div className="card flex items-center gap-2 py-6"><Spinner /></div>;

/** Switch row used by the control panel and the experiments. */
function Switch({ on, onChange, label, hint, danger }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string; danger?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-card px-3.5 py-3 text-start">
      <span className="min-w-0"><span className="block font-extrabold">{label}</span>{hint && <span className="block text-xs font-semibold text-ink-soft">{hint}</span>}</span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? (danger ? "bg-rose-600" : "bg-brand-600") : "bg-line"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-all ${on ? "start-[1.375rem]" : "start-0.5"}`} /></span>
    </button>
  );
}

// ============================================================ 1. today at a glance
type Today = {
  new24: number; new_prev: number; active24: number; active_prev: number; d1_elig: number; d1_back: number; req24: number; e5xx24: number; e5xx_prev: number; slow24: number;
  ai_n24: number; ai_cost24: number; ai_cost_prev: number; ai_refused24: number; ai_failed24: number; pending_stuck: number; pi24: number; pi_prev: number; reports: number;
  db_bytes: number; conns: number; cron: { status: string; start_time: string } | null; flags: Record<string, boolean | string>;
};

export function TodaySummary({ onOpen }: { onOpen: (tab: "control" | "review" | "monitor") => void }) {
  const { tr, toast, errMsg } = useApp();
  const [d, setD] = useState<Today | null>(null);
  const load = useCallback(() => { api<Today>("/admin/today").then(setD).catch((e) => toast(errMsg(e), "err")); }, [toast, errMsg]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Loading />;
  const delta = (a: number, b: number, fmt: (n: number) => string = String) => { const x = a - b; return x === 0 ? "=" : `${x > 0 ? "+" : "-"}${fmt(Math.abs(x))}`; };
  const d1 = pct(d.d1_back, d.d1_elig);
  const cronAge = d.cron ? (Date.now() - new Date(d.cron.start_time).getTime()) / 3600_000 : 99;
  const problems: { text: string; tab?: "control" | "review" | "monitor" }[] = [];
  if (d.flags.ai_off === true) problems.push({ text: tr("الذكاء الاصطناعي متوقف الآن", "AI is paused right now"), tab: "control" });
  if (d.flags.notifications_off === true) problems.push({ text: tr("كل الإشعارات متوقفة الآن", "All notifications are paused right now"), tab: "control" });
  if (d.flags.maintenance_ar || d.flags.maintenance_en) problems.push({ text: tr("رسالة الصيانة ظاهرة للمستخدمين", "The maintenance message is visible to users"), tab: "control" });
  if (d.e5xx24 > 0) problems.push({ text: tr(`أخطاء سيرفر 5xx: ${d.e5xx24}`, `Server errors (5xx): ${d.e5xx24}`), tab: "monitor" });
  if (d.pending_stuck > 0) problems.push({ text: tr(`طلبات AI عالقة: ${d.pending_stuck}`, `Stuck AI requests: ${d.pending_stuck}`), tab: "monitor" });
  if (!d.cron || d.cron.status !== "succeeded" || cronAge > 3) problems.push({ text: tr("الكرون لم يعمل بنجاح خلال 3 ساعات", "The scheduler has not run successfully in 3 hours"), tab: "monitor" });
  if (d.ai_n24 >= 10 && d.ai_failed24 / d.ai_n24 > 0.2) problems.push({ text: tr("فشل AI مرتفع", "High AI failure rate"), tab: "monitor" });
  if (d.reports > 0) problems.push({ text: tr(`${d.reports} بلاغ رفض خاطئ في انتظار مراجعتك`, `${d.reports} wrong-refusal reports waiting`), tab: "review" });
  const tiles: { l: string; v: string; sub: string; bad?: boolean }[] = [
    { l: tr("مسجّلون جدد (24 س)", "New sign-ups (24 h)"), v: String(d.new24), sub: delta(d.new24, d.new_prev) },
    { l: tr("نشطون (24 س)", "Active (24 h)"), v: String(d.active24), sub: delta(d.active24, d.active_prev) },
    { l: tr("عودة اليوم التالي", "Back the next day"), v: `${d1}%`, sub: tr(`المعيار ~28% · ${d.d1_back}/${d.d1_elig}`, `benchmark ~28% · ${d.d1_back}/${d.d1_elig}`), bad: d.d1_elig >= 20 && d1 < 15 },
    { l: tr("أخطاء 5xx", "5xx errors"), v: String(d.e5xx24), sub: delta(d.e5xx24, d.e5xx_prev), bad: d.e5xx24 > 0 },
    { l: tr("طلبات (24 س)", "Requests (24 h)"), v: d.req24.toLocaleString(), sub: tr(`بطيئة ${d.slow24}`, `${d.slow24} slow`) },
    { l: tr("تكلفة AI (24 س)", "AI cost (24 h)"), v: money(d.ai_cost24), sub: delta(d.ai_cost24, d.ai_cost_prev, money) },
    { l: tr("طلبات AI / مرفوضة / فاشلة", "AI calls / declined / failed"), v: `${d.ai_n24} / ${d.ai_refused24} / ${d.ai_failed24}`, sub: tr(`رفض ${pct(d.ai_refused24, d.ai_n24)}%`, `${pct(d.ai_refused24, d.ai_n24)}% declined`) },
    { l: tr("إيراد Pi (24 س)", "Pi revenue (24 h)"), v: `${d.pi24} Pi`, sub: delta(d.pi24, d.pi_prev) },
  ];
  return (
    <section className="space-y-3" aria-label={tr("اليوم في دقيقة", "Today in a minute")}>
      <div className="flex items-center justify-between gap-2"><h2 className="h2">{tr("اليوم في دقيقة", "Today in a minute")}</h2><button className="chip" onClick={load}>{tr("تحديث", "Refresh")}</button></div>
      {problems.length === 0 ? <Notice tone="ok">{tr("كل شيء يعمل: لا أخطاء ولا طلبات عالقة والكرون سليم.", "All good: no errors, nothing stuck and the scheduler is healthy.")}</Notice> : (
        <ul className="space-y-1.5">{problems.map((p) => (
          <li key={p.text}><button className="flex w-full items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 text-start text-sm font-bold text-rose-600" onClick={() => p.tab && onOpen(p.tab)}><span>{p.text}</span>{p.tab && <Icon name="arrowL" size={16} />}</button></li>
        ))}</ul>
      )}
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">{tiles.map((t, i) => (
        <div key={t.l} style={{ ["--i" as string]: i }} className="fade-up card !p-3"><p className="text-[11px] font-bold text-ink-soft">{t.l}</p><p className={`text-2xl font-extrabold tabular-nums ${t.bad ? "text-rose-600" : ""}`} dir="ltr">{t.v}</p><p className="text-[11px] font-bold text-ink-soft tabular-nums">{t.sub}</p></div>
      ))}</div>
      <p className="muted">{tr(`الكرون: ${d.cron ? rel(d.cron.start_time, tr) : "لا بيانات"} · القاعدة ${(d.db_bytes / 1048576).toFixed(1)} MB · ${d.conns} اتصالات. الأسهم تقارن بآخر 24 ساعة قبلها.`, `Scheduler: ${d.cron ? rel(d.cron.start_time, tr) : "no data"} · DB ${(d.db_bytes / 1048576).toFixed(1)} MB · ${d.conns} connections. Deltas compare with the 24 h before.`)}</p>
    </section>
  );
}

// ============================================================ 2. funnel
type FRow = { key?: string; registered: number; profile_ok: number; meal: number; challenge: number; d2: number; d7_elig: number; d7: number };
type Funnel = { overall: FRow; by_country: FRow[]; by_source: FRow[] };

export function FunnelCard() {
  const { tr, lang, toast, errMsg } = useApp();
  const [days, setDays] = useState(30);
  const [f, setF] = useState<Funnel | null>(null);
  const [by, setBy] = useState<"country" | "source">("country");
  useEffect(() => { setF(null); api<Funnel>(`/admin/funnel?days=${days}`).then(setF).catch((e) => toast(errMsg(e), "err")); }, [days, toast, errMsg]);
  const name = (k: string) => { if (by === "source") return k === "invite" ? tr("بدعوة", "Invited") : tr("مباشر", "Direct"); if (k === "??") return tr("غير معروف", "Unknown"); try { return new Intl.DisplayNames([lang], { type: "region" }).of(k) ?? k; } catch { return k; } };
  if (!f) return <Loading />;
  const o = f.overall;
  const stages: [string, number][] = [[tr("سجّلوا", "Registered"), o.registered], [tr("أكملوا الملف", "Completed profile"), o.profile_ok], [tr("سجّلوا أول وجبة", "Logged a meal"), o.meal], [tr("أنجزوا تحديًا", "Finished a challenge"), o.challenge], [tr("عادوا بعد اليوم الأول", "Came back after day 1"), o.d2]];
  const rows = by === "country" ? f.by_country : f.by_source;
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="h2">{tr("قمع الاحتفاظ", "Retention funnel")}</h2><div className="flex gap-1.5">{[7, 30, 90].map((n) => <button key={n} className="chip" aria-pressed={days === n} onClick={() => setDays(n)}>{tr(`${n} يوم`, `${n} d`)}</button>)}</div></div>
      <ol className="space-y-1.5">{stages.map(([l, n], i) => {
        const p = pct(n, o.registered);
        const drop = i > 0 ? pct(stages[i - 1][1] - n, stages[i - 1][1]) : 0;
        return (
          <li key={l} className="relative overflow-hidden rounded-xl border border-line px-3 py-2">
            <span className="bar-grow absolute inset-y-0 start-0 bg-brand-50" style={{ width: `${p}%` }} aria-hidden />
            <span className="relative flex items-center gap-2 text-sm font-bold"><span className="min-w-0 flex-1">{l}</span><span className="tabular-nums">{n}</span><span className="w-10 text-end text-xs tabular-nums text-ink-soft">{p}%</span>{i > 0 && drop > 0 && <span className="w-14 text-end text-[11px] font-bold tabular-nums text-rose-600">-{drop}%</span>}</span>
          </li>
        );
      })}</ol>
      <p className="muted">{tr(`عودة بعد 7 أيام: ${pct(o.d7, o.d7_elig)}% (${o.d7}/${o.d7_elig} ممن مرّ عليهم 7 أيام). المعيار الصناعي للصحة واللياقة: ~28% يوم 1، ~18% يوم 7، ~8% يوم 30. الأسهم الحمراء = نسبة من لم يكمل الخطوة.`, `Back after 7 days: ${pct(o.d7, o.d7_elig)}% (${o.d7}/${o.d7_elig} of those who passed 7 days). Health and fitness benchmark: ~28% day 1, ~18% day 7, ~8% day 30. Red = share who did not reach the next step.`)}</p>
      <div className="flex gap-1.5">{(["country", "source"] as const).map((k) => <button key={k} className="chip" aria-pressed={by === k} onClick={() => setBy(k)}>{k === "country" ? tr("حسب الدولة", "By country") : tr("حسب المصدر", "By source")}</button>)}</div>
      <ul className="space-y-1.5">{rows.map((r) => (
        <li key={r.key} className="rounded-xl border border-line px-3 py-2">
          <div className="flex items-center justify-between gap-2 text-sm font-extrabold"><span>{name(r.key ?? "")}</span><span className="tabular-nums text-ink-soft">{r.registered}</span></div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-bold tabular-nums">
            {([[tr("ملف", "Profile"), r.profile_ok], [tr("وجبة", "Meal"), r.meal], [tr("تحدٍّ", "Challenge"), r.challenge], [tr("عودة", "Back"), r.d2]] as [string, number][]).map(([l, n]) => <span key={l} className="rounded-full bg-brand-50 px-2 py-0.5">{l} {pct(n, r.registered)}%</span>)}
            {r.d7_elig > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5">{tr("يوم 7", "Day 7")} {pct(r.d7, r.d7_elig)}%</span>}
          </div>
        </li>
      ))}</ul>
    </section>
  );
}

// ============================================================ 3. after the 7-day challenge
type NextWeek = { finished: number; people: number; seen: number; accepted: number; declined: number; started: number; continued: number; others: number; others_kept: number; by_focus: { focus: Focus; accepted: number; continued: number }[] };

/** Who chose the next-week plan, and who really did a challenge in that week. Small numbers are shown as counts first. */
export function NextWeekAdmin() {
  const { tr, toast, errMsg } = useApp();
  const [days, setDays] = useState(90);
  const [d, setD] = useState<NextWeek | null>(null);
  useEffect(() => { setD(null); api<NextWeek>(`/admin/next-week?days=${days}`).then(setD).catch((e) => toast(errMsg(e), "err")); }, [days, toast, errMsg]);
  if (!d) return <Loading />;
  const stages: [string, number, number][] = [[tr("أكملوا ٧ أيام", "Finished 7 days"), d.finished, d.finished], [tr("شاهدوا العرض", "Saw the offer"), d.seen, d.finished], [tr("اختاروا الأسبوع القادم", "Chose the next week"), d.accepted, d.seen], [tr("أنجزوا تحديًا خلاله", "Did a challenge in it"), d.continued, d.started]];
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="h2">{tr("بعد تحدي ٧ أيام", "After the 7-day challenge")}</h2><div className="flex gap-1.5">{[30, 90, 365].map((n) => <button key={n} className="chip" aria-pressed={days === n} onClick={() => setDays(n)}>{tr(`${n} يوم`, `${n} d`)}</button>)}</div></div>
      <ol className="space-y-1.5">{stages.map(([l, n, of]) => (
        <li key={l} className="relative overflow-hidden rounded-xl border border-line px-3 py-2">
          <span className="bar-grow absolute inset-y-0 start-0 bg-brand-50" style={{ width: `${pct(n, of)}%` }} aria-hidden />
          <span className="relative flex items-center gap-2 text-sm font-bold"><span className="min-w-0 flex-1">{l}</span><span className="tabular-nums" dir="ltr">{n} / {of}</span><span className="w-10 text-end text-xs tabular-nums text-ink-soft">{of ? `${pct(n, of)}%` : "—"}</span></span>
        </li>
      ))}</ol>
      {d.by_focus.length > 0 && <div className="flex flex-wrap gap-1.5 text-xs font-bold">{d.by_focus.map((f) => <span key={f.focus} className="rounded-full bg-brand-50 px-2.5 py-1">{tr(FOCUS_LABEL[f.focus].ar, FOCUS_LABEL[f.focus].en)}: <span className="tabular-nums" dir="ltr">{f.continued}/{f.accepted}</span></span>)}</div>}
      <p className="muted">{tr(`${d.people} شخصًا. رفضوا العرض: ${d.declined}. من لم يختاروه وأنجزوا تحديًا في الأيام السبعة التالية: ${d.others_kept}/${d.others}. الصف الأخير يحسب من بدأ أسبوعهم فقط.`, `${d.people} people. Declined: ${d.declined}. Did not choose it but did a challenge in the following seven days: ${d.others_kept}/${d.others}. The last row counts only weeks that have started.`)}</p>
    </section>
  );
}

// ============================================================ 4. control panel
type Flags = Record<string, boolean | string>;
export function ControlPanel() {
  const { tr, toast, errMsg } = useApp();
  const [flags, setFlags] = useState<Flags | null>(null);
  const [ar, setAr] = useState("");
  const [en, setEn] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<{ flags: Flags }>("/admin/flags").then((r) => { setFlags(r.flags); setAr(String(r.flags.maintenance_ar ?? "")); setEn(String(r.flags.maintenance_en ?? "")); }).catch((e) => toast(errMsg(e), "err")); }, [toast, errMsg]);
  const set = async (key: string, value: boolean | string) => {
    setBusy(true);
    try { const r = await api<{ flags: Flags }>("/admin/flags", { body: { key, value } }); setFlags(r.flags); toast(tr("تم الحفظ", "Saved"), "ok"); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  if (!flags) return <Loading />;
  const on = (k: string) => flags[k] === true;
  const ai: [string, string][] = [["ai_off_generate", tr("الوصفات والتمارين والتحديات", "Recipes, workouts and challenges")], ["ai_off_scan", tr("تحليل صورة الطبق", "Photo scan")], ["ai_off_fridge", tr("اقتراحات التلاجة", "Fridge ideas")], ["ai_off_chat", tr("محادثة المساعد", "Coach chat")], ["ai_off_refine", tr("تعديل النتائج", "Refining results")]];
  return (
    <div className="space-y-4">
      <Notice tone="info" icon="info">{tr("هذه المفاتيح تعمل فورًا (خلال ثوانٍ) بدون إعادة نشر، وكل تغيير يُسجَّل في سجل الإدارة. لا يُخصم كريدت من طلب مرفوض بسبب الإيقاف.", "These switches take effect within seconds without a redeploy, and every change is written to the audit log. A request blocked by a pause never costs credit.")}</Notice>
      <section className="card space-y-2.5">
        <h2 className="h2">{tr("الذكاء الاصطناعي", "Healthy AI")}</h2>
        <Switch danger on={on("ai_off")} onChange={(v) => set("ai_off", v)} label={tr("إيقاف كل الذكاء الاصطناعي", "Pause all AI")} hint={tr("للطوارئ: لو التكلفة ارتفعت أو المزوّد توقف.", "For emergencies: a cost spike or a provider outage.")} />
        <p className="pt-1 text-xs font-extrabold text-ink-soft">{tr("أو أوقف نوعًا واحدًا:", "Or pause a single kind:")}</p>
        {ai.map(([k, l]) => <Switch key={k} danger on={on(k)} onChange={(v) => set(k, v)} label={l} />)}
      </section>
      <section className="card space-y-2.5">
        <h2 className="h2">{tr("الإشعارات", "Notifications")}</h2>
        <Switch danger on={on("notifications_off")} onChange={(v) => set("notifications_off", v)} label={tr("إيقاف كل الإشعارات", "Pause every notification")} hint={tr("Pi وWeb Push: التذكير والبث والأحداث.", "Pi and Web Push: reminders, broadcasts and events.")} />
      </section>
      <section className="card space-y-3">
        <h2 className="h2">{tr("رسالة الصيانة", "Maintenance message")}</h2>
        <p className="muted">{tr("شريط يظهر أعلى التطبيق لكل الزوار. اتركه فارغًا ثم احفظ لإخفائه.", "A bar shown at the top of the app to every visitor. Leave it empty and save to hide it.")}</p>
        <input className="field" value={ar} maxLength={200} onChange={(e) => setAr(e.target.value)} placeholder="النص بالعربي" />
        <input className="field" dir="ltr" value={en} maxLength={200} onChange={(e) => setEn(e.target.value)} placeholder="Text in English" />
        <div className="flex gap-2"><button className="btn-primary flex-1" disabled={busy} onClick={async () => { await set("maintenance_ar", ar); await set("maintenance_en", en); }}>{busy ? <Spinner size={18} /> : <Icon name="check" size={18} />}{tr("حفظ الرسالة", "Save message")}</button>{(ar || en) && <button className="btn-soft" disabled={busy} onClick={async () => { setAr(""); setEn(""); await set("maintenance_ar", ""); await set("maintenance_en", ""); }}>{tr("إخفاء", "Hide")}</button>}</div>
      </section>
    </div>
  );
}

// ============================================================ 6. review queue
type Queue = { reports: { id: number; created_at: string; username: string; kind: string; reason: string; text: string }[]; recipes: { id: string; username: string; title: string; hidden: boolean; shared_at: string; like_count: number }[] };
export function ReviewQueue() {
  const { tr, toast, errMsg } = useApp();
  const [q, setQ] = useState<Queue | null>(null);
  const load = useCallback(() => { api<Queue>("/admin/queue").then(setQ).catch((e) => toast(errMsg(e), "err")); }, [toast, errMsg]);
  useEffect(() => { load(); }, [load]);
  const act = async (action: string, id: string | number) => { try { await api("/admin/queue", { body: { action, id } }); load(); } catch (e) { toast(errMsg(e), "err"); } };
  if (!q) return <Loading />;
  return (
    <div className="space-y-4">
      <section className="card space-y-3">
        <div className="flex items-center justify-between gap-2"><h2 className="h2">{tr("بلاغات الرفض الخاطئ", "Wrong-refusal reports")}</h2><span className="rounded-full bg-sun-50 px-2.5 py-1 text-xs font-extrabold text-sun-600 tabular-nums">{q.reports.length}</span></div>
        {q.reports.length === 0 ? <p className="muted">{tr("لا بلاغات في الانتظار.", "No reports waiting.")}</p> : (
          <ul className="space-y-2">{q.reports.map((r) => (
            <li key={r.id} className="rounded-xl border border-line p-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"><span className="rounded-md bg-sun-100 px-1.5 font-bold text-sun-600" dir="ltr">{r.kind}</span><span className="rounded-md bg-brand-50 px-1.5 font-bold text-ink-soft" dir="ltr">{r.reason}</span><span className="text-ink-soft" dir="ltr">@{r.username}</span><span className="ms-auto text-ink-soft">{rel(r.created_at, tr)}</span></div>
              {r.text && <p className="mt-1.5 break-words text-sm font-semibold">{r.text}</p>}
              <button className="btn-soft btn-sm mt-2" onClick={() => act("dismiss_report", r.id)}><Icon name="check" size={16} />{tr("تمت المراجعة", "Reviewed")}</button>
            </li>
          ))}</ul>
        )}
        <p className="muted">{tr("بعد المراجعة اضغط «تمت المراجعة». لو تكرر نمط واحد، عدّل الفلتر (ملف safety.ts) وأضف الجملة لقائمة الاختبارات.", "After reviewing, press Reviewed. If a pattern repeats, adjust the filter (safety.ts) and add the sentence to the tests.")}</p>
      </section>
      <section className="card space-y-3">
        <h2 className="h2">{tr("وصفات المجتمع الأحدث", "Newest community recipes")}</h2>
        {q.recipes.length === 0 ? <p className="muted">{tr("لا وصفات منشورة.", "No shared recipes.")}</p> : (
          <ul className="space-y-2">{q.recipes.map((r) => (
            <li key={r.id} className={`flex items-center gap-3 rounded-xl border border-line p-3 ${r.hidden ? "opacity-60" : ""}`}>
              <a href={`/r/${r.id}`} target="_blank" rel="noreferrer" className="min-w-0 flex-1"><p className="truncate font-extrabold">{r.title}</p><p className="text-xs text-ink-soft"><bdi dir="ltr">@{r.username}</bdi> · {rel(r.shared_at, tr)} · {r.like_count} {tr("إعجاب", "likes")}</p></a>
              <button className={r.hidden ? "btn-soft btn-sm" : "btn-ghost btn-sm !text-rose-600"} onClick={() => act(r.hidden ? "show_recipe" : "hide_recipe", r.id)}>{r.hidden ? tr("إظهار", "Show") : tr("إخفاء", "Hide")}</button>
            </li>
          ))}</ul>
        )}
      </section>
    </div>
  );
}

// ============================================================ 9. economics
type Econ = { weeks: { week: string; ai_cost: number | string; ai_n: number; pi: number | string; purchases: number; active: number }[]; top_users: { username: string; n: number; cost: number | string }[]; usdPerPi: number; rateSource: string };
export function EconomyPanel() {
  const { tr, toast, errMsg } = useApp();
  const [e, setE] = useState<Econ | null>(null);
  useEffect(() => { api<Econ>("/admin/economics").then(setE).catch((x) => toast(errMsg(x), "err")); }, [toast, errMsg]);
  if (!e) return <Loading />;
  const weeks = [...e.weeks].reverse();
  const totalCost = weeks.reduce((s, w) => s + Number(w.ai_cost), 0);
  const totalUsd = weeks.reduce((s, w) => s + Number(w.pi) * e.usdPerPi, 0);
  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {[[tr("تكلفة AI (8 أسابيع)", "AI cost (8 weeks)"), money(totalCost)], [tr("إيراد Pi بالدولار", "Pi revenue in USD"), money(totalUsd)], [tr("الصافي", "Net"), money(totalUsd - totalCost)], [tr("سعر Pi المستخدم", "Pi rate used"), `$${e.usdPerPi.toFixed(3)}`]].map(([l, v], i) => (
          <div key={l} style={{ ["--i" as string]: i }} className="fade-up card !p-3"><p className="text-[11px] font-bold text-ink-soft">{l}</p><p className="text-xl font-extrabold tabular-nums" dir="ltr">{v}</p></div>
        ))}
      </section>
      <section className="card space-y-2.5">
        <h2 className="h2">{tr("أسبوعيًا", "Week by week")}</h2>
        <ul className="space-y-2">{weeks.map((w) => {
          const usd = Number(w.pi) * e.usdPerPi, cost = Number(w.ai_cost);
          return (
            <li key={w.week} className="rounded-2xl border border-line p-3">
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-extrabold" dir="ltr">{w.week}</p><span className={`text-sm font-extrabold tabular-nums ${usd - cost < 0 ? "text-rose-600" : "text-brand-700"}`} dir="ltr">{usd - cost >= 0 ? "+" : "-"}{money(Math.abs(usd - cost))}</span></div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-bold tabular-nums">
                <span className="rounded-full bg-brand-50 px-2 py-0.5">{tr("إيراد", "Revenue")} {Number(w.pi)} Pi ≈ {money(usd)}</span>
                <span className="rounded-full bg-brand-50 px-2 py-0.5">{tr("تكلفة AI", "AI cost")} {money(cost)} · {w.ai_n} {tr("طلب", "calls")}</span>
                <span className="rounded-full bg-brand-50 px-2 py-0.5">{w.purchases} {tr("عملية شراء", "purchases")}</span>
                <span className="rounded-full bg-brand-50 px-2 py-0.5">{w.active} {tr("نشط", "active")}{w.active > 0 ? ` · ${money(cost / w.active)}/${tr("مستخدم", "user")}` : ""}</span>
              </div>
            </li>
          );
        })}</ul>
        <p className="muted">{tr("الإيراد = مشتريات Pi المكتملة، محوّلًا بسعر اليوم لكل الأسابيع (تقدير). تكلفة AI تقدير من التوكنات الفعلية.", "Revenue = completed Pi purchases converted at today's rate for every week (an estimate). AI cost is estimated from real token usage.")}</p>
      </section>
      <section className="card space-y-2.5">
        <h2 className="h2">{tr("أكثر الاستخدامات تكلفة (30 يومًا)", "Heaviest AI users (30 days)")}</h2>
        <ul className="divide-y divide-line text-sm">{e.top_users.map((u) => (<li key={u.username} className="flex items-center gap-3 py-2"><bdi dir="ltr" className="min-w-0 flex-1 truncate font-extrabold">@{u.username}</bdi><span className="tabular-nums text-ink-soft">{u.n} {tr("طلب", "calls")}</span><span className="font-extrabold tabular-nums" dir="ltr">{money(Number(u.cost))}</span></li>))}</ul>
      </section>
    </div>
  );
}

// ============================================================ 7. experiments
type Exp = { key: string; title_ar: string; title_en: string; enabled: boolean; test_pct: number; variants: { variant: "control" | "test"; users: number; d1_elig: number; d1: number; d7_elig: number; d7: number; avg_days: number | string }[] };
export function ExperimentsPanel() {
  const { tr, lang, toast, errMsg } = useApp();
  const [list, setList] = useState<Exp[] | null>(null);
  const load = useCallback(() => { api<{ experiments: Exp[] }>("/admin/experiments").then((r) => setList(r.experiments)).catch((e) => toast(errMsg(e), "err")); }, [toast, errMsg]);
  useEffect(() => { load(); }, [load]);
  const save = async (key: string, enabled: boolean, test_pct: number) => { try { await api("/admin/experiments", { body: { key, enabled, test_pct } }); load(); toast(tr("تم الحفظ", "Saved"), "ok"); } catch (e) { toast(errMsg(e), "err"); } };
  if (!list) return <Loading />;
  return (
    <div className="space-y-4">
      <Notice tone="info" icon="info">{tr("عند تشغيل تجربة يُقسَّم المستخدمون: «الاختبار» يحصل على الميزة و«الضابطة» لا. وعند إيقافها يحصل الجميع على الميزة كما هو الحال الآن. النتائج تُقارن العودة بعد اليوم 1 واليوم 7 من لحظة التعيين، وتحتاج عشرات المستخدمين في كل مجموعة لتكون ذات معنى.", "When an experiment runs, people are split: the TEST group gets the feature, the CONTROL group does not. When stopped, everyone gets the feature as today. Results compare return after day 1 and day 7 from assignment, and need dozens of users per group to mean anything.")}</Notice>
      {list.map((x) => {
        const min = Math.min(...x.variants.map((v) => v.users), x.variants.length < 2 ? 0 : 9999);
        return (
          <section key={x.key} className="card space-y-3">
            <div className="flex items-center justify-between gap-2"><h2 className="h2">{lang === "ar" ? x.title_ar : x.title_en}</h2><span className="text-xs font-bold text-ink-soft" dir="ltr">{x.key}</span></div>
            <Switch on={x.enabled} onChange={(v) => save(x.key, v, x.test_pct)} label={x.enabled ? tr("التجربة تعمل", "Running") : tr("متوقفة: الجميع يحصل على الميزة", "Stopped: everyone gets the feature")} />
            <div><p className="mb-1.5 text-xs font-extrabold text-ink-soft">{tr("نسبة مجموعة الاختبار (تحصل على الميزة)", "Share in the test group (gets the feature)")}</p><div className="flex flex-wrap gap-1.5">{[10, 25, 50, 75, 90].map((n) => <button key={n} className="chip" aria-pressed={x.test_pct === n} onClick={() => save(x.key, x.enabled, n)}>{n}%</button>)}</div></div>
            {x.variants.length === 0 ? <p className="muted">{tr("لا بيانات بعد: تظهر بعد تعيين المستخدمين.", "No data yet: it appears once people are assigned.")}</p> : (
              <div className="grid grid-cols-2 gap-2">{x.variants.map((v) => (
                <div key={v.variant} className={`rounded-2xl p-3 ${v.variant === "test" ? "bg-brand-50" : "bg-canvas"}`}>
                  <p className="text-sm font-extrabold">{v.variant === "test" ? tr("الاختبار", "Test") : tr("الضابطة", "Control")} <span className="text-xs font-bold text-ink-soft tabular-nums">({v.users})</span></p>
                  <p className="mt-1 text-xs font-bold tabular-nums">{tr("عودة يوم 1", "Day-1 return")}: {pct(v.d1, v.d1_elig)}% <span className="text-ink-soft">({v.d1}/{v.d1_elig})</span></p>
                  <p className="text-xs font-bold tabular-nums">{tr("عودة يوم 7", "Day-7 return")}: {pct(v.d7, v.d7_elig)}% <span className="text-ink-soft">({v.d7}/{v.d7_elig})</span></p>
                  <p className="text-xs font-bold tabular-nums">{tr("متوسط أيام النشاط", "Avg active days")}: {Number(v.avg_days)}</p>
                </div>
              ))}</div>
            )}
            {x.variants.length > 0 && min < 30 && <p className="muted">{tr("عدد المستخدمين في إحدى المجموعتين أقل من 30: النتائج مبدئية ولا تُعتمد للقرار.", "One group has fewer than 30 people: results are preliminary and not a basis for a decision.")}</p>}
          </section>
        );
      })}
    </div>
  );
}

// ============================================================ 8. notification performance
type NP = { by_kind: { kind: string; sent: number; opened: number }[]; by_hour: { hour: number; sent: number; opened: number }[] };
export function NotifPerf() {
  const { tr, toast, errMsg } = useApp();
  const [d, setD] = useState<NP | null>(null);
  const [days, setDays] = useState(14);
  useEffect(() => { setD(null); api<NP>(`/admin/notif-perf?days=${days}`).then(setD).catch((e) => toast(errMsg(e), "err")); }, [days, toast, errMsg]);
  if (!d) return <Loading />;
  const label: Record<string, string> = { reminder: tr("التذكير اليومي", "Daily reminder"), broadcast: tr("رسائل البث", "Broadcasts"), expiry: tr("انتهاء الباقة", "Plan expiry"), streak: tr("إنجاز السلسلة", "Streak milestone"), weekly: tr("ملخص الأسبوع", "Weekly summary"), risk: tr("السلسلة في خطر", "Streak at risk"), cheer: tr("تشجيع", "Cheer"), duo_turn: tr("دور الصديق", "Friend's turn"), duo_nudge: tr("تذكير الصديق", "Friend reminder"), duo_renew: tr("تجديد التحدي", "Challenge renewed"), group: tr("إنهاء تحدي المجتمع", "Community challenge done") };
  const off = -new Date().getTimezoneOffset() / 60; // viewer's UTC offset in hours
  const hours = d.by_hour.map((h) => ({ ...h, local: (((h.hour + off) % 24) + 24) % 24 })).filter((h) => h.sent >= 10).sort((a, b) => b.opened / b.sent - a.opened / a.sent).slice(0, 3);
  const maxRate = Math.max(1, ...d.by_kind.map((k) => pct(k.opened, k.sent)));
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="h2">{tr("أداء الإشعارات", "Notification performance")}</h2><div className="flex gap-1.5">{[7, 14, 30].map((n) => <button key={n} className="chip" aria-pressed={days === n} onClick={() => setDays(n)}>{tr(`${n} يوم`, `${n} d`)}</button>)}</div></div>
      {d.by_kind.length === 0 ? <p className="muted">{tr("لا بيانات بعد.", "No data yet.")}</p> : (
        <ul className="space-y-1.5">{d.by_kind.map((k) => {
          const r = pct(k.opened, k.sent);
          return (
            <li key={k.kind} className="relative overflow-hidden rounded-xl border border-line px-3 py-2">
              <span className="bar-grow absolute inset-y-0 start-0 bg-brand-50" style={{ width: `${(r / maxRate) * 100}%` }} aria-hidden />
              <span className="relative flex items-center gap-2 text-sm font-bold"><span className="min-w-0 flex-1 truncate">{label[k.kind] ?? k.kind}</span><span className="text-xs tabular-nums text-ink-soft">{k.opened}/{k.sent}</span><span className="w-10 text-end font-extrabold tabular-nums">{r}%</span></span>
            </li>
          );
        })}</ul>
      )}
      {hours.length > 0 && <p className="muted">{tr(`أفضل ساعات فتح التذكير اليومي (بتوقيتك): ${hours.map((h) => `${h.local}:00 (${pct(h.opened, h.sent)}%)`).join("، ")}`, `Best reminder open hours (your time): ${hours.map((h) => `${h.local}:00 (${pct(h.opened, h.sent)}%)`).join(", ")}`)}</p>}
      <p className="muted">{tr("«فُتح» = دخل المستخدم التطبيق خلال 24 ساعة من وصول الإشعار. تُحسب الساعات التي أُرسل فيها 10 إشعارات فأكثر فقط.", "\"Opened\" = the person opened the app within 24 h of the notice. Only hours with 10+ sends are ranked.")}</p>
    </section>
  );
}

// ============================================================ 5. user detail for support
type UD = {
  profile: { username: string; created_at: string; country: string | null; language: string; kyc_verified: boolean; last_seen_at: string | null; notify_pi: boolean; notify_news: boolean; notify_events: boolean; reminder_hour: number; leaderboard_visible: boolean; deleted_at: string | null; timezone: string; menu_region: string | null };
  balances: { plan: number; pack: number; trial: number; total: number; planActive: boolean; planExpiresAt: string | null };
  ledger: { change: number; balance_kind: string; reason: string; created_at: string }[];
  ai: { id: string; type: string; status: string; error: string | null; credit_cost: number; est_cost_usd: number | string | null; tokens_in: number | null; tokens_out: number | null; created_at: string }[];
  purchases: { kind: string; item_key: string; amount_pi: number | string; status: string; fail_reason: string | null; created_at: string }[];
  planExpiresAt: string | null; reports: number; streak: { current: number; longest: number; total: number }; badges: number; duos: number;
};
export function UserDetailSheet({ username, onClose, country }: { username: string | null; onClose: () => void; country: (c: string | null) => string }) {
  const { tr, toast, errMsg } = useApp();
  const [d, setD] = useState<UD | null>(null);
  const load = useCallback(() => { if (!username) return; api<UD>(`/admin/user?u=${encodeURIComponent(username)}`).then(setD).catch((e) => toast(errMsg(e), "err")); }, [username, toast, errMsg]);
  useEffect(() => { setD(null); load(); }, [load]);
  const act = async (body: Record<string, string>, ok: string) => { try { await api("/admin/user", { body: { username, ...body } }); toast(ok, "ok"); load(); } catch (e) { toast(errMsg(e), "err"); } };
  const p = d?.profile;
  const yn = (v: boolean) => (v ? tr("نعم", "yes") : tr("لا", "no"));
  return (
    <Sheet open={!!username} onClose={onClose} title={username ? `@${username}` : ""}>
      {!d || !p ? <div className="flex justify-center py-8"><Spinner /></div> : (
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            <span className="rounded-full bg-brand-50 px-2.5 py-1">{country(p.country)}</span>
            <span className="rounded-full bg-brand-50 px-2.5 py-1" dir="ltr">{p.language} · {p.timezone}</span>
            {!p.kyc_verified && <span className="rounded-full bg-sun-100 px-2.5 py-1 text-sun-600">no KYC</span>}
            {p.deleted_at && <span className="rounded-full bg-rose-100 px-2.5 py-1 text-rose-600">{tr("محذوف", "deleted")}</span>}
          </div>
          <dl className="grid grid-cols-2 gap-2">
            {[[tr("سجّل", "Joined"), rel(p.created_at, tr)], [tr("آخر ظهور", "Last seen"), rel(p.last_seen_at, tr)], [tr("السلسلة", "Streak"), `${d.streak.current} (${tr("أفضل", "best")} ${d.streak.longest})`], [tr("شارات / تحديات مع أصدقاء", "Badges / duos"), `${d.badges} / ${d.duos}`], [tr("بلاغات رفض", "Refusal reports"), String(d.reports)], [tr("تذكير الساعة", "Reminder hour"), `${p.reminder_hour}:00`]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-canvas px-3 py-2"><dt className="text-[11px] font-bold text-ink-soft">{l}</dt><dd className="font-extrabold tabular-nums">{v}</dd></div>
            ))}
          </dl>
          <p className="text-xs font-bold text-ink-soft">{tr("الإشعارات", "Notifications")}: Pi {yn(p.notify_pi)} · {tr("أخبار", "news")} {yn(p.notify_news)} · {tr("أحداث", "events")} {yn(p.notify_events)}</p>

          <section className="space-y-1.5">
            <h3 className="font-extrabold">{tr("الكريدت", "Credits")}: <span className="tabular-nums">{d.balances.total}</span> <span className="text-xs font-bold text-ink-soft">({tr("خطة", "plan")} {d.balances.plan} · {tr("باقة", "pack")} {d.balances.pack} · {tr("تجريبي", "trial")} {d.balances.trial})</span></h3>
            {d.planExpiresAt && <p className="text-xs text-ink-soft">{tr("الباقة تنتهي", "Plan ends")}: {new Date(d.planExpiresAt).toLocaleDateString()}</p>}
            <ul className="divide-y divide-line">{d.ledger.map((l, i) => (<li key={i} className="flex items-center gap-2 py-1.5 text-xs"><span className={`w-8 font-extrabold tabular-nums ${l.change > 0 ? "text-brand-700" : "text-rose-600"}`} dir="ltr">{l.change > 0 ? "+" : ""}{l.change}</span><span className="flex-1 font-bold" dir="ltr">{l.reason} · {l.balance_kind}</span><span className="text-ink-soft">{rel(l.created_at, tr)}</span></li>))}</ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-extrabold">{tr("آخر طلبات الذكاء الاصطناعي", "Recent AI requests")}</h3>
            {d.ai.length === 0 ? <p className="muted">{tr("لا طلبات.", "No requests.")}</p> : (
              <ul className="space-y-1.5">{d.ai.map((r) => (
                <li key={r.id} className="rounded-xl border border-line px-3 py-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"><span className="font-extrabold" dir="ltr">{r.type}</span><span className={`rounded-md px-1.5 font-bold ${r.status === "completed" ? "bg-brand-50 text-brand-800" : r.status === "refunded" ? "bg-sun-100 text-sun-600" : "bg-rose-100 text-rose-600"}`} dir="ltr">{r.status}{r.error ? `: ${r.error}` : ""}</span><span className="ms-auto text-ink-soft">{rel(r.created_at, tr)}</span></div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-soft tabular-nums" dir="ltr"><span>in {r.tokens_in ?? 0} · out {r.tokens_out ?? 0}</span><span>{r.est_cost_usd !== null ? `$${Number(r.est_cost_usd).toFixed(5)}` : ""}</span>
                    {r.status === "completed" && r.credit_cost > 0 && <button className="btn-ghost btn-sm ms-auto !min-h-8 !px-2 !text-xs" onClick={() => act({ action: "refund", requestId: r.id }, tr("أُرجع الكريدت", "Credit returned"))}>{tr("رجّع الكريدت", "Return credit")}</button>}
                  </div>
                </li>
              ))}</ul>
            )}
          </section>

          <section className="space-y-1.5">
            <h3 className="font-extrabold">{tr("المشتريات", "Purchases")}</h3>
            {d.purchases.length === 0 ? <p className="muted">{tr("لا مشتريات.", "None.")}</p> : <ul className="divide-y divide-line">{d.purchases.map((b, i) => (<li key={i} className="flex items-center gap-2 py-1.5 text-xs"><span className="flex-1 font-bold" dir="ltr">{b.item_key} · {Number(b.amount_pi)} Pi</span><span className={`font-bold ${b.status === "completed" ? "text-brand-700" : "text-ink-soft"}`} dir="ltr">{b.status}</span><span className="text-ink-soft">{rel(b.created_at, tr)}</span></li>))}</ul>}
          </section>

          <div className="grid grid-cols-1 gap-2">
            <button className="btn-soft" onClick={() => act({ action: p.leaderboard_visible ? "hide_leaderboard" : "show_leaderboard" }, tr("تم", "Done"))}><Icon name={p.leaderboard_visible ? "eyeOff" : "check"} size={18} />{p.leaderboard_visible ? tr("إخفاؤه من الترتيب", "Hide from the leaderboard") : tr("إظهاره في الترتيب", "Show on the leaderboard")}</button>
          </div>
          <p className="muted">{tr("لا تظهر هنا أي بيانات صحية (وزن، هدف، أكل، حالات). إرجاع الكريدت يحدث مرة واحدة لكل طلب ويُسجَّل في سجل الإدارة.", "No health data is shown here (weight, goal, food, conditions). A credit can be returned once per request and is written to the audit log.")}</p>
        </div>
      )}
    </Sheet>
  );
}

// ============================================================ payments that stopped
const STAGE: Record<string, [string, string]> = { auth: ["تسجيل صلاحية الدفع", "Payment permission"], create: ["إنشاء الطلب", "Creating the order"], sdk: ["خطأ من Pi SDK", "Pi SDK error"], approve: ["موافقة السيرفر", "Server approval"], complete: ["التأكيد النهائي", "Final confirmation"], cancelled: ["ألغاها المستخدم", "Cancelled by the person"], no_answer: ["المحفظة لم ترد", "No answer from the wallet"] };
export function PaymentProblems() {
  const { tr, toast, errMsg } = useApp();
  const [d, setD] = useState<{ attempts: number; people: number; status: Record<string, number>; reasons: { stage: string; message: string; n: number; last: string; platforms: string[] }[] } | null>(null);
  useEffect(() => { api<NonNullable<typeof d>>("/admin/payments").then(setD).catch((x) => toast(errMsg(x), "err")); }, [toast, errMsg]);
  if (!d) return <Loading />;
  return (
    <section className="card space-y-3">
      <div><h2 className="h2">{tr("محاولات الدفع (30 يومًا)", "Payment attempts (30 days)")}</h2><p className="muted">{tr(`${d.attempts} محاولة من ${d.people} شخص، اكتمل منها ${d.status.completed ?? 0}`, `${d.attempts} attempts by ${d.people} people, ${d.status.completed ?? 0} completed`)}</p></div>
      {d.reasons.length === 0 ? <p className="muted">{tr("لا توجد أسباب مسجّلة بعد.", "No reasons recorded yet.")}</p> : (
        <ul className="divide-y divide-line">{d.reasons.map((r) => (
          <li key={`${r.stage}${r.message}`} className="flex items-start gap-3 py-2.5"><span className="w-9 shrink-0 text-lg font-extrabold tabular-nums">{r.n}</span><span className="min-w-0 flex-1"><span className="block font-extrabold">{tr(...(STAGE[r.stage] ?? [r.stage, r.stage]))}</span>{r.message && <span className="block break-words text-sm" dir="ltr">{r.message}</span>}<span className="muted block" dir="ltr">{r.platforms.join(" · ")} · {r.last.slice(0, 10)}</span></span></li>
        ))}</ul>
      )}
    </section>
  );
}
