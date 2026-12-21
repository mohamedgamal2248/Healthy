"use client";
import { useState } from "react";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import type { SampleWeek as Week } from "@/server/sample-week";

const TYPE = { breakfast: ["فطار", "Breakfast", "sun"], lunch: ["غدا", "Lunch", "utensils"], dinner: ["عشا", "Dinner", "moon"], snack: ["سناك", "Snack", "leaf"] } as const;

/** One example week, a day at a time. It is labelled as a sample everywhere: a person's own plan follows their body, goal and country. */
export function SampleWeek({ week }: { week: Week }) {
  const { tr, lang } = useApp();
  const [i, setI] = useState(0);
  const d = week.days[i];
  const num = (n: number) => (lang === "ar" ? n.toLocaleString("ar-EG") : String(n));
  return (
    <section className="card space-y-4" aria-label={tr("مثال لخطة أسبوع", "Sample weekly plan")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="h2">{tr("مثال: أسبوع كامل في Healthy Plus", "Sample: a full week in Healthy Plus")}</h3>
        <span className="rounded-full bg-sun-50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-sun-600">{tr(`هدف ${num(week.target)} سعرة يوميًا`, `${week.target} kcal daily target`)}</span>
      </div>
      <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label={tr("أيام الأسبوع", "Days of the week")}>
        {week.days.map((_, n) => (
          <button key={n} role="tab" aria-selected={i === n} aria-label={tr(`اليوم ${num(n + 1)}`, `Day ${n + 1}`)} onClick={() => setI(n)} className={`min-h-12 rounded-xl text-center font-extrabold transition ${i === n ? "bg-brand-600 text-white shadow-sm" : "bg-brand-50 text-brand-800"}`}>
            <span className="block text-[10px] leading-none opacity-80">{tr("يوم", "Day")}</span><span className="tabular-nums">{num(n + 1)}</span>
          </button>
        ))}
      </div>
      <ul className="divide-y divide-line rounded-2xl border border-line" role="tabpanel">
        {d.slots.map((s, n) => (
          <li key={n} className="flex items-center gap-3 px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon name={TYPE[s.type][2]} size={18} /></span>
            <span className="min-w-0 flex-1"><span className="block text-xs font-extrabold text-brand-700">{lang === "ar" ? TYPE[s.type][0] : TYPE[s.type][1]}</span><span className="block font-bold leading-snug">{lang === "ar" ? s.name_ar : s.name_en}</span></span>
            <span className="shrink-0 text-xs font-bold tabular-nums text-ink-soft">{num(s.calories)} {tr("سعرة", "kcal")}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-3 text-sm font-extrabold"><span>{tr("إجمالي اليوم", "Day total")}</span><span className="tabular-nums">{num(d.total_kcal)} {tr("سعرة", "kcal")} · {num(d.protein_g)} {tr("جم بروتين", "g protein")}</span></p>
      <p className="muted">{tr("هذا مثال فقط. خطتك تُبنى من هدفك وجسمك ومطبخ بلدك وحساسية الأكل لو أضفتها، وتأتي معها قائمة مشتريات.", "This is only an example. Yours is built from your goal, body, local cuisine and any allergies you add, and comes with a shopping list.")}</p>
    </section>
  );
}
