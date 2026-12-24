"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import { useApp } from "@/components/AppProvider";
import { Field, Gate, PageHeader, PageSkeleton, Spinner } from "@/components/ui";
import { BadgeGrid } from "@/components/Challenge";
import { WeightChart } from "@/components/Domain";
import { Icon } from "@/components/Icon";
import { WeeklyCard, weekCycle } from "@/components/WeeklyCard";
import { streakLevel } from "@/lib/streak";
import { PlusInsights } from "@/components/Plus";
import type { WeekSummary } from "@/lib/reminder";

type P = {
  today: string; limited?: boolean; weights: { weight_kg: number; logged_date: string; is_official: boolean }[]; habitToday: { water_cups: number | null; sleep_hours: number | null; steps: number | null } | null;
  habitsWeek: { date: string; water_cups: number | null }[]; weekDays: string[]; streak: { current: number; longest: number; total: number }; badges: { badge_key: string }[]; waterTarget: number;
  goal?: "lose" | "gain" | "maintain" | null; calories?: { avg7: number | null; daysLogged: number; partialDays?: number; target: number | null };
};

const goalLabel = (g: string, l: "ar" | "en") => ({ lose: ["خسارة وزن", "lose weight"], gain: ["زيادة وزن", "gain weight"], maintain: ["ثبات الوزن", "keep weight"] } as Record<string, [string, string]>)[g]?.[l === "ar" ? 0 : 1] ?? "";

/** Only good news is shown here. A move away from the goal shows nothing (people quit tracking after bad news). */
function encouragement(goal: string | null, delta: number | null, days: number, tr: (ar: string, en: string) => string): { text: string; tone: "good" } | null {
  if (delta === null) return null;
  const span = days === 30 ? tr("آخر ٣٠ يوم", "the last 30 days") : days === 90 ? tr("آخر ٣ شهور", "the last 3 months") : tr("آخر سنة", "the last year");
  const kg = Math.abs(delta).toFixed(1);
  const toward = goal === "lose" ? delta < 0 : goal === "gain" ? delta > 0 : Math.abs(delta) <= 1;
  if (toward) return { tone: "good", text: goal === "maintain" ? tr(`وزنك ثابت في ${span}. الاستمرار هو السر.`, `Your weight is steady over ${span}. Consistency is the secret.`) : tr(`${goal === "lose" ? "نزلت" : "زدت"} ${kg} كجم في ${span}. أحسنت، كمّل كده.`, `${goal === "lose" ? "Down" : "Up"} ${kg} kg over ${span}. Great work, keep going.`) };
  return null;
}

/** Seven small dots for the current 7-day cycle (gold = day done); a finished week starts again from zero. */
function MiniWeek({ streak, doneToday }: { streak: number; doneToday: boolean }) {
  const c = weekCycle(streak, doneToday);
  return <div className="mt-2 flex justify-center gap-1" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < c.done ? "bg-sun-500" : "bg-line"}`} />)}</div>;
}

/** The streak level (recognition only: no rewards) with how far the next level is. */
function LevelCard({ current, longest }: { current: number; longest: number }) {
  const { tr } = useApp();
  const l = streakLevel(current);
  return (
    <section className="fade-up card !p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-extrabold"><span className="text-sm text-ink-soft">{tr("مستواك", "Your level")}: </span>{tr(l.ar, l.en)}</p>
        <span className="rounded-full bg-sun-50 px-2.5 py-1 text-xs font-extrabold text-sun-600">{tr(`أطول سلسلة ${longest}`, `Best ${longest}`)}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-50" role="progressbar" aria-valuenow={l.pct} aria-valuemin={0} aria-valuemax={100}><div className="bar-grow h-full rounded-full bg-sun-500" style={{ width: `${Math.max(4, l.pct)}%` }} /></div>
      <p className="muted mt-1.5">{l.next ? tr(`${l.toNext} يوم للوصول إلى «${l.next.ar}»`, `${l.toNext} days to reach "${l.next.en}"`) : tr("وصلت لأعلى مستوى. أنت بطل!", "You reached the top level. A true hero!")}</p>
    </section>
  );
}

/** Last 7 days (ending yesterday): the same numbers as the Sunday notice. Hidden until there is something to show. */
function WeekReport() {
  const { tr } = useApp();
  const { data } = useGet<WeekSummary & { start: string; end: string }>("/progress/week", () => undefined);
  if (!data || data.activeDays === 0) return null;
  const tiles: [string, string][] = [[`${data.activeDays}/7`, tr("أيام نشاط", "Active days")], [String(data.challenges), tr("تحديات منجزة", "Challenges done")], [`${data.foodDays}/7`, tr("أيام تسجيل أكل", "Days of food logging")]];
  return (
    <section className="fade-up card space-y-3 !p-3.5">
      <h2 className="h2">{tr("تقرير أسبوعك", "Your week")}</h2>
      <div className="grid grid-cols-3 gap-2 text-center">{tiles.map(([v, l], i) => (
        <div key={l} style={{ ["--i" as string]: i }} className="fade-up rounded-2xl bg-brand-50 p-2.5"><p className="text-xl font-extrabold tabular-nums">{v}</p><p className="text-[.6875rem] font-bold text-ink-soft">{l}</p></div>
      ))}</div>
      {data.weightDelta !== null && data.towardGoal && Math.abs(data.weightDelta) >= 0.1 && <p className="rounded-xl bg-brand-50 px-3 py-2 text-center text-sm font-bold text-brand-800">{tr(`وزنك تغيّر ${data.weightDelta > 0 ? "+" : "-"}${Math.abs(data.weightDelta).toFixed(1)} كجم هذا الأسبوع. كمّل كده.`, `Your weight moved ${data.weightDelta > 0 ? "+" : "-"}${Math.abs(data.weightDelta).toFixed(1)} kg this week. Keep going.`)}</p>}
    </section>
  );
}

function Inner() {
  const { tr, toast, errMsg, me } = useApp();
  const { data: d, setData: setD, reload: load } = useGet<P>("/progress", (e) => toast(errMsg(e), "err"));
  const [w, setW] = useState("");
  const [sleep, setSleep] = useState("");
  const [steps, setSteps] = useState("");
  const [range, setRange] = useState<30 | 90 | 365>(90);
  // Opened from the floating "+" (/progress#weight): bring the weight form into view once data is on screen.
  const loaded = !!d;
  useEffect(() => {
    if (!loaded || window.location.hash !== "#weight") return;
    const el = document.getElementById("weight");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.querySelector("input")?.focus({ preventScroll: true });
  }, [loaded]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (d) { setSleep(d.habitToday?.sleep_hours?.toString() ?? ""); setSteps(d.habitToday?.steps?.toString() ?? ""); } }, [d?.today, d?.habitToday?.sleep_hours, d?.habitToday?.steps]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <PageSkeleton />;

  const cups = d.habitToday?.water_cups ?? 0;
  const setCups = async (n: number) => { const v = Math.max(0, Math.min(40, n)); setD({ ...d, habitToday: { ...(d.habitToday ?? { sleep_hours: null, steps: null }), water_cups: v } }); try { await api("/habits", { body: { water_cups: v } }); } catch (e) { toast(errMsg(e), "err"); load(); } };
  const saveHabits = async () => {
    setBusy(true);
    try { await api("/habits", { body: { ...(sleep !== "" ? { sleep_hours: Number(sleep) } : {}), ...(steps !== "" ? { steps: Math.round(Number(steps)) } : {}) } }); toast(tr("تم حفظ عادات اليوم", "Today's habits saved"), "ok"); load(); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const logWeight = async () => {
    setBusy(true);
    try { const r = await api<{ official: boolean; planRefreshed: boolean }>("/weight", { body: { weight_kg: Number(w) } }); setW(""); toast(r.official ? tr("تم تسجيل وزن الأسبوع", "This week's weight logged") : tr("حُفظ كملاحظة (وزن الأسبوع الرسمي مسجّل بالفعل)", "Saved as a note (this week's official weight is already logged)"), "ok"); if (r.planRefreshed) toast(tr("تم تجديد خطتك الغذائية", "Your diet plan was refreshed"), "ok"); load(); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const all = d.weights.map((x) => ({ date: x.logged_date, kg: Number(x.weight_kg), official: x.is_official }));
  const cutoff = new Date(`${d.today}T12:00:00Z`); cutoff.setUTCDate(cutoff.getUTCDate() - range);
  const pts = all.filter((p) => p.date >= cutoff.toISOString().slice(0, 10));
  const last = pts[pts.length - 1];
  const first = pts[0];
  const latest = all[all.length - 1];
  const start = all[0];
  const change = latest && start && all.length > 1 ? latest.kg - start.kg : null;
  const cheer = encouragement(d.goal ?? null, last && first && pts.length > 1 ? last.kg - first.kg : null, range, tr);

  // Nothing recorded yet: no zeros and no locks, just the three small things that start this page.
  const fresh = !all.length && d.streak.total === 0 && d.streak.longest === 0 && !d.badges.length && !(d.calories && (d.calories.daysLogged || d.calories.partialDays));

  return (
    <div className="mx-auto max-w-3xl space-y-5 py-5">
      <PageHeader title={tr("تقدمي", "My progress")} />
      {fresh && (
        <section className="card space-y-3">
          <div><h2 className="h2">{tr("ابدأ أول سطر في تقدمك", "Start your progress")}</h2><p className="muted">{tr("اختر واحدة. الرسوم والشارات والمستويات بتظهر هنا أول ما تبدأ.", "Pick one. Charts, badges and levels appear here once you start.")}</p></div>
          <div className="space-y-2">
            <Link href="/today" className="card-row"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white"><Icon name="check" size={20} /></span><span className="min-w-0 flex-1 font-extrabold">{tr("أنجز تحديًا صغيرًا", "Do one small challenge")}</span><Icon name="chevronR" size={18} className="text-ink-soft rtl:rotate-180" /></Link>
            <Link href="/diary?add=meals" className="card-row"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sun-500 text-white"><Icon name="utensils" size={20} /></span><span className="min-w-0 flex-1 font-extrabold">{tr("سجّل وجبة", "Log a meal")}</span><Icon name="chevronR" size={18} className="text-ink-soft rtl:rotate-180" /></Link>
            <a href="#weight" className="card-row"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><Icon name="scale" size={20} /></span><span className="min-w-0 flex-1 font-extrabold">{tr("سجّل وزنك", "Log your weight")}</span><Icon name="chevronD" size={18} className="text-ink-soft" /></a>
          </div>
        </section>
      )}
      {!fresh && <>
      {/* Weight + streak side by side */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card flex flex-col !p-3.5">
          <p className="text-sm font-bold text-ink-soft">{tr("وزنك", "Your weight")}</p>
          <p className="text-3xl font-extrabold tabular-nums">{latest ? latest.kg.toFixed(1) : "—"}<span className="text-base font-bold text-ink-soft"> {tr("كجم", "kg")}</span></p>
          {latest && <p className="text-xs font-bold text-ink-soft">{new Date(`${latest.date}T12:00:00Z`).toLocaleDateString(tr("ar-EG", "en-GB"), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</p>}
          <p className="text-xs font-bold text-ink-soft">{change === null ? (d.goal ? tr(`هدفك: ${goalLabel(d.goal, "ar")}`, `Goal: ${goalLabel(d.goal, "en")}`) : tr("سجّل وزنك لتبدأ", "Log your weight to start")) : tr(`${change > 0 ? "+" : ""}${change.toFixed(1)} كجم منذ البداية`, `${change > 0 ? "+" : ""}${change.toFixed(1)} kg since you started`)}</p>
          <a href="#weight" className="btn-primary btn-sm mt-auto !mt-3"><Icon name="scale" size={16} />{tr("سجّل وزنك", "Log weight")}</a>
        </div>
        <div className="card flex flex-col items-center !p-3.5 text-center">
          <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${d.streak.current > 0 ? "bg-sun-500 text-white" : "bg-canvas text-ink-soft"}`}><Icon name="flame" size={24} /></span>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-sun-600">{d.streak.current}</p>
          <p className="text-xs font-bold text-ink-soft">{tr("يوم متتالي", "day streak")} · {tr(`الأطول ${d.streak.longest}`, `best ${d.streak.longest}`)}</p>
          <MiniWeek streak={d.streak.current} doneToday={(d.weekDays ?? []).includes(d.today)} />
        </div>
      </div>

      <LevelCard current={d.streak.current} longest={d.streak.longest} />
      <WeekReport />
      <WeeklyCard streak={d.streak.current} doneToday={(d.weekDays ?? []).includes(d.today)} />
      </>}

      <section id="weight" className="card scroll-mt-24 space-y-3">
        <div className="flex items-center justify-between"><h2 className="h2">{tr("الوزن", "Weight")}</h2>{last && first && pts.length > 1 && <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-extrabold text-brand-800 tabular-nums">{last.kg - first.kg > 0 ? "+" : ""}{(last.kg - first.kg).toFixed(1)} kg</span>}</div>
        {all.length > 0 && <WeightChart points={pts} />}
        {all.length > 1 && <div className="flex justify-center gap-1.5">{([[30, tr("٣٠ يوم", "30 days")], [90, tr("٣ شهور", "3 months")], [365, tr("سنة", "1 year")]] as const).map(([k, l]) => <button key={k} className="chip" aria-pressed={range === k} onClick={() => (d.limited && k !== 30 ? toast(tr("الحساب المجاني يعرض آخر ٣٠ يومًا. Healthy Plus يعرض سنة كاملة.", "The free account shows the last 30 days. Healthy Plus shows a full year."), "ok") : setRange(k))}>{l}{d.limited && k !== 30 ? " ·" : ""}</button>)}</div>}
        {cheer && <p className="rounded-xl bg-brand-50 px-3 py-2 text-center text-sm font-bold text-brand-800">{cheer.text}</p>}
        <div className="space-y-3 rounded-2xl bg-brand-50/60 p-3">
          <label htmlFor="weight-input" className="label !mb-0">{tr("وزنك اليوم", "Your weight today")}</label>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-soft !min-h-14 !w-12 !px-0" aria-label={tr("أقل 0.1", "Less 0.1")} onClick={() => setW(Math.max(20, Math.round(((Number(w) || latest?.kg || 70) - 0.1) * 10) / 10).toFixed(1))}><Icon name="minus" /></button>
            <div className="relative flex-1">
              <input id="weight-input" className="field !h-14 !px-12 text-center !text-2xl font-extrabold tabular-nums" type="number" inputMode="decimal" step="0.1" min={20} max={400} placeholder={latest ? latest.kg.toFixed(1) : "0.0"} value={w} onChange={(e) => setW(e.target.value)} />
              <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-soft">{tr("كجم", "kg")}</span>
            </div>
            <button type="button" className="btn-soft !min-h-14 !w-12 !px-0" aria-label={tr("أكثر 0.1", "More 0.1")} onClick={() => setW(Math.min(400, Math.round(((Number(w) || latest?.kg || 70) + 0.1) * 10) / 10).toFixed(1))}><Icon name="plus" /></button>
          </div>
          <button className="btn-primary w-full" onClick={logWeight} disabled={busy || !(Number(w) >= 20)}>{busy ? <Spinner size={18} /> : <Icon name="scale" />}{tr("سجّل وزني", "Log my weight")}</button>
        </div>
        <p className="muted">{tr("أول وزن في الأسبوع هو الوزن الرسمي الذي تعتمد عليه خطتك. باقي الأوزان تُحفظ كملاحظات.", "The first weight each week is the official one your plan uses. Extra entries are kept as notes.")}</p>
      </section>

      {!fresh && d.calories && (
        <Link href="/diary" className="card flex items-center justify-between gap-3">
          <span><span className="block text-sm font-bold text-ink-soft">{tr(`متوسط سعراتك في الأيام المسجّلة كاملة (${d.calories.daysLogged} من ٧ أيام)`, `Average over fully logged days only (${d.calories.daysLogged} of 7 days)`)}</span><span className="block text-3xl font-extrabold tabular-nums">{d.calories.avg7 ?? "—"}</span></span>
          <span className="text-end text-xs font-bold">{d.calories.avg7 === null ? <span className="text-ink-soft">{d.calories.partialDays ? tr("سجّل كل وجبات اليوم ليظهر", "Log a full day to see it") : tr("سجّل أكلك لتظهر", "Log food to see it")}</span> : d.calories.target ? (Math.abs(d.calories.avg7 - d.calories.target) <= d.calories.target * 0.1 ? <span className="text-brand-700">{tr("ضمن هدفك", "On target")}</span> : <span className="text-sun-600">{d.calories.avg7 > d.calories.target ? tr(`أعلى من هدفك (${d.calories.target})`, `Above your goal (${d.calories.target})`) : tr(`أقل من هدفك (${d.calories.target})`, `Below your goal (${d.calories.target})`)}</span>) : null}<span className="block text-ink-soft">{(d.calories.daysLogged === 1 ? tr("يوم واحد مسجّل", "1 day logged") : tr(`${d.calories.daysLogged} أيام مسجّلة`, `${d.calories.daysLogged} days logged`))}</span></span>
        </Link>
      )}

      <section className="card space-y-4">
        <h2 className="h2">{tr("عادات اليوم", "Today's habits")}</h2>
        <div>
          <div className="mb-2 flex items-center justify-between"><span className="flex items-center gap-2 font-extrabold"><Icon name="drop" className="text-sky-600" />{tr("المياه", "Water")}</span><span className="text-sm font-bold text-ink-soft tabular-nums">{cups} / {d.waterTarget} {tr("أكواب", "cups")}</span></div>
          <div className="h-3 overflow-hidden rounded-full bg-sky-50"><div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${Math.min(100, (cups / d.waterTarget) * 100)}%` }} /></div>
          <div className="mt-3 flex items-center justify-center gap-4"><button className="btn-soft !min-h-12 !w-12 !px-0" onClick={() => setCups(cups - 1)} aria-label={tr("كوب أقل", "One less")}><Icon name="minus" /></button><span className="w-10 text-center text-2xl font-extrabold tabular-nums">{cups}</span><button className="btn-primary !min-h-12 !w-12 !px-0" onClick={() => setCups(cups + 1)} aria-label={tr("كوب إضافي", "One more")}><Icon name="plus" /></button></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr("ساعات النوم", "Sleep hours")}><input className="field" type="number" inputMode="decimal" step="0.5" min={0} max={24} value={sleep} onChange={(e) => setSleep(e.target.value)} /></Field>
          <Field label={tr("الخطوات", "Step count")}><input className="field" type="number" inputMode="numeric" min={0} value={steps} onChange={(e) => setSteps(e.target.value)} /></Field>
        </div>
        <button className="btn-soft w-full" onClick={saveHabits} disabled={busy || (sleep === "" && steps === "")}><Icon name="check" />{tr("حفظ النوم والخطوات", "Save sleep and steps")}</button>
      </section>

      {!fresh && <PlusInsights plus={!!me?.balances?.planActive} />}

      {!fresh && <section><h2 className="h2 mb-3">{tr("شاراتك", "Your badges")}</h2><BadgeGrid earned={d.badges} /></section>}
    </div>
  );
}
export default function ProgressPage() { return <Gate><Inner /></Gate>; }
