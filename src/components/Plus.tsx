"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Insights } from "@/lib/insights";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { Spinner } from "./ui";

export const AVATARS = ["leaf", "heart", "bolt", "flame", "star", "trophy", "dumbbell", "carrot"] as const;
const ACCENTS = [["green", "#059669"], ["blue", "#2563eb"], ["purple", "#7c3aed"], ["rose", "#e11d48"]] as const;

/** "December 2026" / "ديسمبر ٢٠٢٦" for the member-since title. */
export const sinceLabel = (iso: string, lang: "ar" | "en") => new Date(iso).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { month: "long", year: "numeric" });

/** Profile: pick the app colour and the avatar icon (Plus only). Free accounts see what it is and one button. */
export function PlusStyle() {
  const { tr, me, refresh, toast, errMsg } = useApp();
  const [busy, setBusy] = useState(false);
  const on = !!me?.balances?.planActive;
  const accent = me?.profile.accent ?? "green", avatar = me?.profile.avatar ?? null;
  const save = async (body: { accent?: string | null; avatar?: string | null }) => {
    setBusy(true);
    try { await api("/me", { method: "PATCH", body }); await refresh(); } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  return (
    <section className={`card space-y-4 ${on ? "!border-sun-400" : ""}`} aria-label={tr("مظهر Plus", "Plus look")}>
      <div className="flex items-center gap-2"><Icon name="sparkles" size={20} className="text-sun-500" /><h2 className="h2">{tr("مظهرك", "Your look")}</h2><PlusBadge /></div>
      {!on ? <PlusNudge text={tr("اختر لون التطبيق وأيقونة حسابك مع Healthy Plus.", "Pick the app colour and your account icon with Healthy Plus.")} /> : (
        <>
          <div>
            <p className="label">{tr("لون التطبيق", "App colour")}</p>
            <div className="flex gap-3" role="radiogroup" aria-label={tr("لون التطبيق", "App colour")}>{ACCENTS.map(([k, c]) => (
              <button key={k} type="button" role="radio" aria-checked={accent === k} disabled={busy} onClick={() => save({ accent: k === "green" ? null : k })} className={`h-11 w-11 rounded-full transition active:scale-90 ${accent === k ? "ring-2 ring-sun-500 ring-offset-2" : ""}`} style={{ background: c }} aria-label={k} />
            ))}</div>
          </div>
          <div>
            <p className="label">{tr("أيقونة الحساب", "Account icon")}</p>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={tr("أيقونة الحساب", "Account icon")}>
              <button type="button" role="radio" aria-checked={!avatar} disabled={busy} onClick={() => save({ avatar: null })} className={`flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-sm font-extrabold uppercase text-white ${!avatar ? "ring-2 ring-sun-500 ring-offset-2" : ""}`}>{me?.profile.username.slice(0, 1)}</button>
              {AVATARS.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={avatar === k} disabled={busy} onClick={() => save({ avatar: k })} className={`flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-white transition active:scale-90 ${avatar === k ? "ring-2 ring-sun-500 ring-offset-2" : ""}`} aria-label={k}><Icon name={k} size={20} /></button>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/** Small "Plus" mark next to a name in the community lists. */
export function PlusBadge({ big }: { big?: boolean }) {
  const { tr } = useApp();
  return <span className={`inline-flex items-center gap-1 rounded-full bg-sun-50 font-extrabold leading-none text-sun-600 ring-1 ring-sun-200 ${big ? "px-2.5 py-1.5 text-xs" : "px-1.5 py-0.5 text-[10px]"}`} title={tr("مشترك Healthy Plus", "Healthy Plus member")}><Icon name="sparkles" size={big ? 14 : 10} />Plus</span>;
}

/** Free vs Healthy Plus, side by side. Free accounts that already exist keep everything; the limits are for new accounts. */
export function PlusCompare({ trial }: { trial: number }) {
  const { tr } = useApp();
  const yes = tr("نعم", "Yes");
  const rows: [string, string, string][] = [
    [tr("تسجيل الوجبات والكتالوج والتحديات والمجتمع", "Meal log, catalogue, challenges and community"), yes, yes],
    [tr("طلبات Healthy AI", "Healthy AI requests"), tr(`${trial} مكافأة التحدي`, `${trial} from the starter challenge`), tr("٦٠ كل شهر", "60 every month")],
    [tr("خطة غذائية أسبوعية وقائمة تسوق", "Weekly diet plan and shopping list"), "—", yes],
    [tr("تقرير أسبوعي مع ملخص Healthy AI", "Weekly report with a Healthy AI summary"), "—", yes],
    [tr("إحصائيات ٣٠ و٩٠ يومًا وتصدير بياناتك", "30 / 90-day insights and data export"), "—", yes],
    [tr("رسم الوزن (للحسابات الجديدة)", "Weight chart (new accounts)"), tr("٣٠ يومًا", "30 days"), tr("سنة كاملة", "A full year")],
    [tr("المفضلة (للحسابات الجديدة)", "Favourites (new accounts)"), "10", tr("بلا حد", "No limit")],
    [tr("شارة Plus في المجتمع", "Plus badge in the community"), "—", yes],
  ];
  return (
    <section className="card !p-0 overflow-hidden" aria-label={tr("المجاني مقابل Healthy Plus", "Free vs Healthy Plus")}>
      <div className="grid grid-cols-[1.6fr_1fr_1fr] bg-brand-50 px-3 py-2.5 text-xs font-extrabold text-ink-soft">
        <span>{tr("الميزة", "Feature")}</span><span className="text-center">{tr("مجاني", "Free")}</span><span className="text-center text-brand-800">Healthy Plus</span>
      </div>
      <ul>{rows.map(([f, a, b]) => (
        <li key={f} className="grid grid-cols-[1.6fr_1fr_1fr] items-center gap-1 border-t border-line px-3 py-2.5 text-sm font-semibold">
          <span className="leading-snug">{f}</span>
          <span className="text-center text-ink-soft">{a}</span>
          <span className="text-center font-extrabold text-brand-800">{b}</span>
        </li>
      ))}</ul>
      <p className="border-t border-line bg-brand-50/50 px-3 py-2.5 text-xs font-bold text-ink-soft">{tr("أنهِ تحدي البداية (٧ أيام) وجرّب Plus ٣ أيام مجانًا، بدون كريدت إضافي.", "Finish the 7-day starter challenge and try Plus free for 3 days (no extra credits).")}</p>
    </section>
  );
}

/** A short, honest pitch with one button. The reason says why it appears here. */
export function PlusNudge({ text }: { text: string }) {
  const { tr } = useApp();
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sun-200 bg-sun-50 p-3.5 text-sm font-bold">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sun-500 text-white"><Icon name="sparkles" size={18} /></span>
      <span className="min-w-0 flex-1">{text}</span>
      <Link href="/pricing" className="btn-sun btn-sm">{tr("شاهد Plus", "See Plus")}</Link>
    </div>
  );
}

/** Free accounts on the weekly report: two real numbers, the rest blurred, one button. */
export function ReportTeaser({ streak, challenges }: { streak: number; challenges: number }) {
  const { tr } = useApp();
  const locked = [tr("تغيّر الوزن", "Weight change"), tr("وجبة الأسبوع المفضلة", "Favourite meal"), tr("متوسط المياه", "Avg water"), tr("ملخص Healthy AI", "Healthy AI summary")];
  return (
    <section className="card space-y-3">
      <h2 className="h2">{tr("تقرير أسبوعك", "Your week")}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="rounded-2xl bg-brand-50 p-3 text-center"><p className="text-xs font-bold text-ink-soft">{tr("السلسلة", "Streak")}</p><p className="mt-1 text-lg font-extrabold tabular-nums">{streak}</p></div>
        <div className="rounded-2xl bg-brand-50 p-3 text-center"><p className="text-xs font-bold text-ink-soft">{tr("تحديات منجزة", "Challenges done")}</p><p className="mt-1 text-lg font-extrabold tabular-nums">{challenges}</p></div>
        {locked.map((l) => (
          <div key={l} className="relative overflow-hidden rounded-2xl bg-brand-50 p-3 text-center" aria-hidden>
            <p className="text-xs font-bold text-ink-soft">{l}</p><p className="mt-1 select-none text-lg font-extrabold blur-sm">00.0</p>
            <Icon name="lock" size={16} className="absolute end-2 top-2 text-ink-soft" />
          </div>
        ))}
      </div>
      <PlusNudge text={tr("باقي التقرير مع Healthy Plus: تغيّر وزنك، ووجبتك المفضلة، وملخص كتبه Healthy AI لأسبوعك.", "The rest of the report comes with Healthy Plus: your weight change, favourite meal and a Healthy AI summary of your week.")} />
    </section>
  );
}

const csvDownload = (name: string, csv: string) => {
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

/** Progress page: Plus gets 30 / 90-day insights and CSV export; free accounts see what it is and one button. */
export function PlusInsights({ plus }: { plus: boolean }) {
  const { tr, toast, errMsg, lang } = useApp();
  const [days, setDays] = useState<30 | 90>(30);
  const [d, setD] = useState<Insights | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { if (!plus) return; setD(null); api<Insights>(`/progress/insights?days=${days}`).then(setD).catch(() => setD(null)); }, [plus, days]);
  const exportCsv = async (kind: "food" | "weight") => {
    setBusy(kind);
    try { const r = await api<{ name: string; csv: string }>(`/export?kind=${kind}`); csvDownload(r.name, r.csv); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(null); }
  };
  if (!plus) {
    return (
      <section className="card space-y-3" aria-label={tr("إحصائيات Plus", "Plus insights")}>
        <div className="flex items-center gap-2"><Icon name="chart" size={20} className="text-brand-600" /><h2 className="h2">{tr("إحصائيات متقدمة", "Advanced insights")}</h2><PlusBadge /></div>
        <p className="muted">{tr("متوسط سعراتك وبروتينك أسبوعًا بأسبوع على ٣٠ و٩٠ يومًا، وتوزيع البروتين والكربوهيدرات والدهون، وأفضل أسبوع لك. ويمكنك تصدير بياناتك كملف.", "Your weekly calories and protein over 30 and 90 days, your protein / carbs / fat split and your best week. You can also export your data.")}</p>
        <div className="flex h-16 items-end gap-1.5 opacity-60 blur-[2px]" aria-hidden>{[40, 55, 48, 70, 62, 80].map((h, i) => <span key={i} className="flex-1 rounded-t-lg bg-brand-300" style={{ height: `${h}%` }} />)}</div>
        <PlusNudge text={tr("جرّب Plus: أنهِ تحدي البداية وخذ ٣ أيام مجانًا، أو اشترك مباشرة.", "Try Plus: finish the starter challenge for 3 free days, or subscribe straight away.")} />
      </section>
    );
  }
  const max = Math.max(1, d?.target ?? 0, ...(d?.weeks.map((w) => w.kcal ?? 0) ?? []));
  const fmt = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short" });
  return (
    <section className="card space-y-3" aria-label={tr("إحصائيات Plus", "Plus insights")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><Icon name="chart" size={20} className="text-brand-600" /><h2 className="h2">{tr("إحصائيات متقدمة", "Advanced insights")}</h2><PlusBadge /></div>
        <div className="flex gap-1.5">{([30, 90] as const).map((k) => <button key={k} className="chip" aria-pressed={days === k} onClick={() => setDays(k)}>{k === 30 ? tr("٣٠ يوم", "30 days") : tr("٣ شهور", "3 months")}</button>)}</div>
      </div>
      {!d ? <div className="flex justify-center py-6"><Spinner /></div> : d.daysLogged === 0 ? <p className="muted">{tr("سجّل وجباتك لعدة أيام وستظهر إحصائياتك هنا.", "Log your meals for a few days and your insights appear here.")}</p> : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[[tr("أيام مسجّلة", "Days logged"), String(d.daysLogged)], [tr("متوسط السعرات", "Avg kcal"), d.avgKcal == null ? "—" : String(d.avgKcal)], [tr("متوسط البروتين", "Avg protein"), d.avgProtein == null ? "—" : `${d.avgProtein} g`]].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-brand-50 p-2.5"><p className="text-xs font-bold text-ink-soft">{l}</p><p className="mt-1 text-base font-extrabold tabular-nums">{v}</p></div>
            ))}
          </div>
          <div>
            <p className="mb-1.5 text-xs font-extrabold text-ink-soft">{tr("متوسط السعرات الأسبوعي", "Weekly average calories")}{d.target ? ` · ${tr("هدفك", "target")} ${d.target}` : ""}</p>
            <div className="flex h-28 items-end gap-1.5" role="img" aria-label={tr("أعمدة المتوسط الأسبوعي", "Weekly average bars")}>
              {d.weeks.map((w) => (
                <div key={w.start} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] font-bold tabular-nums text-ink-soft">{w.kcal ?? ""}</span>
                  <span className="w-full rounded-t-lg bg-brand-500" style={{ height: `${w.kcal ? Math.max(6, (w.kcal / max) * 70) : 3}%`, opacity: w.kcal ? 1 : 0.25 }} />
                  <span className="truncate text-[10px] font-bold text-ink-soft">{fmt(w.start)}</span>
                </div>
              ))}
            </div>
          </div>
          {d.macros && (
            <div>
              <p className="mb-1.5 text-xs font-extrabold text-ink-soft">{tr("توزيع السعرات", "Calorie split")}</p>
              <div className="flex h-3 overflow-hidden rounded-full" aria-label={tr("بروتين وكربوهيدرات ودهون", "Protein, carbs and fat")}>
                <span style={{ width: `${d.macros.p}%` }} className="bg-brand-600" /><span style={{ width: `${d.macros.c}%` }} className="bg-sun-500" /><span style={{ width: `${d.macros.f}%` }} className="bg-ink-soft/50" />
              </div>
              <p className="mt-1.5 flex flex-wrap gap-x-4 text-xs font-bold text-ink-soft"><span>{tr("بروتين", "Protein")} {d.macros.p}%</span><span>{tr("كربوهيدرات", "Carbs")} {d.macros.c}%</span><span>{tr("دهون", "Fat")} {d.macros.f}%</span></p>
            </div>
          )}
          {d.bestWeek && <p className="text-sm font-bold">{tr(`أفضل أسبوع: بداية ${fmt(d.bestWeek)}`, `Best week: starting ${fmt(d.bestWeek)}`)}</p>}
        </>
      )}
      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <button className="btn-soft btn-sm" disabled={!!busy} onClick={() => exportCsv("food")}>{busy === "food" ? <Spinner size={16} /> : <Icon name="chart" size={16} />}{tr("تصدير سجل الوجبات", "Export food log")}</button>
        <button className="btn-soft btn-sm" disabled={!!busy} onClick={() => exportCsv("weight")}>{busy === "weight" ? <Spinner size={16} /> : <Icon name="scale" size={16} />}{tr("تصدير الوزن", "Export weight")}</button>
      </div>
    </section>
  );
}
