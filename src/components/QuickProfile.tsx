"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useApp } from "./AppProvider";
import { DisclaimerBanner } from "./Domain";
import { Icon } from "./Icon";
import { Spinner } from "./ui";

/**
 * First visit: two questions (goal and age) and one tick unlock everything (meal log, catalogue, Healthy AI, challenges).
 * Height, weight and activity are asked later, only for the daily calorie goal. Meals can be browsed and logged right away.
 */
export function QuickProfile({ onDone }: { onDone: () => void }) {
  const { tr, refresh, toast, errMsg } = useApp();
  const [goal, setGoal] = useState("");
  const [age, setAge] = useState("");
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const ageN = Number(age);
  const [tried, setTried] = useState(false);
  const box = useRef<HTMLElement>(null);
  const missing = { goal: !goal, age: !(ageN >= 5 && ageN <= 120), accept: !accept };
  const start = async () => {
    if (missing.goal || missing.age || missing.accept) { // say what is missing instead of a button that does nothing
      setTried(true);
      box.current?.querySelector(`[data-need="${missing.goal ? "goal" : missing.age ? "age" : "accept"}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    try {
      await api("/me", { method: "PATCH", body: { goal, age: ageN, accept_disclaimer: true } });
      await refresh();
      window.dispatchEvent(new Event("healthy:refresh"));
      toast(tr("جاهز! ابدأ بأول وجبة", "You're set! Start with your first meal"), "ok");
      onDone();
    } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const goals: [string, string, string][] = [["lose", tr("تخسيس", "Lose weight"), "scale"], ["gain", tr("بناء عضلات", "Gain muscle"), "bolt"], ["maintain", tr("ثبات الوزن", "Maintain"), "heart"]];
  const need = (t: string) => <span role="alert" className="mt-1.5 block text-sm font-bold text-rose-600">{t}</span>;
  return (
    <section ref={box} className="fade-up space-y-4 rounded-3xl border-2 border-brand-200 bg-gradient-to-br from-brand-50 to-card p-4" aria-label={tr("ابدأ في ١٥ ثانية", "Start in 15 seconds")}>
      <div><h2 className="h2">{tr("ابدأ في ١٥ ثانية", "Start in 15 seconds")}</h2><p className="muted mt-1">{tr("سؤالين بس. الباقي (الطول والوزن) تضيفه بعدين لهدف السعرات.", "Just two questions. Add height and weight later for your calorie goal.")}</p></div>
      <div data-need="goal">
        <span className="label">{tr("هدفك", "Your goal")}</span>
        <div role="radiogroup" aria-label={tr("الهدف", "Goal")} className="grid grid-cols-3 gap-2">{goals.map(([k, l, ic]) => (
          <button key={k} type="button" role="radio" aria-checked={goal === k} onClick={() => setGoal(k)} className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 text-sm font-extrabold transition active:scale-95 ${goal === k ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line bg-card text-ink-soft"}`}><Icon name={ic} size={20} />{l}</button>
        ))}</div>
        {tried && missing.goal && need(tr("اختر هدفك", "Pick a goal"))}
      </div>
      <label className="block" data-need="age"><span className="label">{tr("عمرك", "Your age")}</span><input className="field" inputMode="numeric" type="number" min={5} max={120} value={age} onChange={(e) => setAge(e.target.value)} placeholder={tr("مثال: ٢٥", "e.g. 25")} />{tried && missing.age && need(tr("اكتب عمرك (من ٥ إلى ١٢٠)", "Enter your age (5 to 120)"))}<span className="muted mt-1.5 block">{tr("لضبط حدود السعرات الآمنة فقط، ولا يُرسل للذكاء الاصطناعي. باقي البيانات الصحية اختيارية.", "Only used for safe calorie limits and never sent to the AI. All other health details are optional.")}</span></label>
      <label data-need="accept" className={`flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-3 ${tried && missing.accept ? "border-rose-600" : "border-brand-200"}`}>
        <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-brand-600" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span className="text-sm font-bold">{tr("أوافق على التنبيه الصحي: المحتوى إرشاد عام وليس تشخيصًا أو علاجًا.", "I accept the health notice: the content is general guidance, not a diagnosis or treatment.")}</span>
      </label>
      {tried && missing.accept && need(tr("ضع علامة على التنبيه الصحي للمتابعة", "Tick the health notice to continue"))}
      <DisclaimerBanner compact />
      <button className="btn-primary w-full" disabled={busy} onClick={start}>{busy ? <Spinner size={18} /> : <Icon name="check" size={18} />}{tr("ابدأ", "Start")}</button>
      <div className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-center text-xs font-extrabold">
        <Link href="/meals" className="flex min-h-14 items-center justify-center rounded-xl bg-card p-2.5 text-brand-800 shadow-sm">{tr("تصفح الوجبات", "Browse meals")}</Link>
        <Link href="/diary?add=meals" className="flex min-h-14 items-center justify-center rounded-xl bg-card p-2.5 text-brand-800 shadow-sm">{tr("سجّل وجبة", "Log a meal")}</Link>
        <Link href="/chef" className="flex min-h-14 items-center justify-center rounded-xl bg-card p-2.5 text-brand-800 shadow-sm">{tr("Healthy AI", "Healthy AI")}</Link>
      </div>
    </section>
  );
}
