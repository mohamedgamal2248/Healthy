"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { Notice, Sheet, Spinner } from "./ui";
import { arDays, arDigits } from "@/lib/arabic";
import { FOCUSES, FOCUS_LABEL, type Focus } from "@/lib/next-week";

export type WeekOffer = { state: "offer"; completed_on: string; streak: number; seen: boolean } | { state: "running"; focus: Focus; starts_on: string; day: number };
type Details = { summary: { challenges: number; food_days: number; water_days: number }; starts_on: string; plans: Record<Focus, { date: string; title_ar: string; title_en: string }[]> };

/** After seven days in a row: a plan for the next seven. It waits on Today until it is answered, then becomes a small progress line. */
export function NextWeekCard({ offer, onAnswered }: { offer: WeekOffer; onAnswered: () => void }) {
  const { tr, lang } = useApp();
  const [open, setOpen] = useState(false);
  // The card stays mounted while the sheet shows the "you're in" step, even though Today already reloaded behind it.
  const [held, setHeld] = useState<{ completed_on: string; streak: number } | null>(null);
  const openFor = held ?? (offer.state === "offer" ? offer : null);
  const n = (x: number) => (lang === "ar" ? x.toLocaleString("ar-EG") : String(x));
  const seen = offer.state === "offer" && offer.seen;
  const completedOn = offer.state === "offer" ? offer.completed_on : null;
  useEffect(() => { if (completedOn && !seen) api("/next-week", { body: { completed_on: completedOn, action: "seen" } }).catch(() => {}); }, [completedOn, seen]);

  return (
    <>
      {offer.state === "offer" ? (
        <section className="fade-up card space-y-3 !border-sun-400 bg-gradient-to-br from-sun-50 via-white to-brand-50" aria-label={tr("خطة أسبوعك القادم", "Your next-week plan")}>
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sun-500 text-white"><Icon name="trophy" size={26} /></span>
            <div className="min-w-0"><p className="text-xs font-extrabold text-sun-600">{tr(`سلسلتك: ${arDigits(arDays(offer.streak))}`, `${offer.streak} days in a row`)}</p><h2 className="h2">{tr("أكملت أسبوعك! نكمّل؟", "Week complete! Keep going?")}</h2></div>
          </div>
          <p className="font-semibold text-ink-soft">{tr("اختر تركيزًا واحدًا وشاهد خطة السبعة أيام القادمة.", "Pick one focus and see your next seven days.")}</p>
          <button className="btn-sun w-full" onClick={() => { setHeld({ completed_on: offer.completed_on, streak: offer.streak }); setOpen(true); }}><Icon name="calendar" size={20} />{tr("شاهد خطة أسبوعي القادم", "See my next week")}</button>
        </section>
      ) : (
        <section className="card-row !border-brand-200" aria-label={tr("أسبوعك الحالي", "Your current week")}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white"><Icon name={FOCUS_LABEL[offer.focus].icon} size={22} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold leading-snug">{tr(`تركيز أسبوعك: ${FOCUS_LABEL[offer.focus].ar}`, `This week's focus: ${FOCUS_LABEL[offer.focus].en}`)}</p>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-100"><div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${(offer.day / 7) * 100}%` }} /></div>
          </div>
          <span className="text-sm font-extrabold tabular-nums">{offer.day === 0 ? tr("يبدأ غدًا", "Starts tomorrow") : tr(`يوم ${n(offer.day)}/٧`, `Day ${offer.day}/7`)}</span>
        </section>
      )}
      {open && openFor && <NextWeekSheet completedOn={openFor.completed_on} onClose={() => { setOpen(false); setHeld(null); }} onAnswered={onAnswered} />}
    </>
  );
}

function NextWeekSheet({ completedOn, onClose, onAnswered }: { completedOn: string; onClose: () => void; onAnswered: () => void }) {
  const { tr, lang, me, toast, errMsg } = useApp();
  const [d, setD] = useState<Details | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [joined, setJoined] = useState(false);
  useEffect(() => { api<Details>("/next-week").then(setD).catch((e) => { toast(errMsg(e), "err"); onClose(); onAnswered(); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const answer = async (action: "accept" | "decline") => {
    setBusy(action);
    try {
      await api("/next-week", { body: { completed_on: completedOn, action, ...(action === "accept" ? { focus } : {}) } });
      onAnswered();
      if (action === "accept") setJoined(true);
      else { toast(tr("تمام. تحدياتك اليومية مستمرة كالمعتاد", "OK. Your daily challenges continue as usual"), "ok"); onClose(); }
    } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(null); }
  };
  const day = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" });
  const n = (x: number) => (lang === "ar" ? x.toLocaleString("ar-EG") : String(x));
  const plus = !!me?.balances?.planActive;

  return (
    <Sheet open onClose={busy ? () => {} : onClose} title={joined ? tr("أسبوعك القادم جاهز", "Your next week is set") : tr("خطة أسبوعك القادم", "Your next-week plan")}>
      {!d ? <div className="flex justify-center py-10"><Spinner /></div> : joined && focus ? (
        <div className="space-y-4">
          <Notice tone="ok" icon="checkCircle">{tr(`تركيزك: ${FOCUS_LABEL[focus].ar}. يبدأ ${day(d.starts_on)}، وكل يوم فيه تحدٍّ من اختيارك.`, `Your focus: ${FOCUS_LABEL[focus].en}. It starts ${day(d.starts_on)}, with one matching challenge every day.`)}</Notice>
          <div className="rounded-2xl bg-brand-50 p-4">
            <p className="font-extrabold">{plus ? tr("أضف وجبات الأسبوع", "Add the week's meals") : tr("تريد وجبات الأسبوع أيضًا؟", "Want the week's meals too?")}</p>
            <p className="muted mt-1">{plus ? tr("خطة ٧ أيام وقائمة مشتريات متاحة لك الآن في Healthy Plus.", "A 7-day meal plan and shopping list are ready for you in Healthy Plus.") : tr("Healthy Plus يبني لك خطة وجبات ٧ أيام وقائمة مشتريات. شاهد مثالًا أولًا.", "Healthy Plus builds a 7-day meal plan and shopping list. See an example first.")}</p>
            <Link href="/plan" className="btn-primary mt-3 w-full"><Icon name="plan" size={18} />{plus ? tr("افتح خطة وجباتي", "Open my meal plan") : tr("شاهد مثال الخطة", "See a sample plan")}</Link>
          </div>
          <button className="btn-ghost w-full" onClick={onClose}>{tr("العودة إلى اليوم", "Back to Today")}</button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">{([[d.summary.challenges, tr("تحديات منجزة", "Challenges done")], [d.summary.food_days, tr("أيام سجّلت أكلك", "Days food logged")], [d.summary.water_days, tr("أيام سجّلت المياه", "Days water logged")]] as [number, string][]).map(([v, l]) => (
            <div key={l} className="rounded-2xl bg-brand-50 p-2.5"><p className="text-2xl font-extrabold tabular-nums">{n(v)}</p><p className="text-xs font-bold leading-tight text-ink-soft">{l}</p></div>
          ))}</div>
          <div>
            <span className="label">{tr("على ماذا تركّز الأسبوع القادم؟", "What should next week focus on?")}</span>
            <div role="radiogroup" aria-label={tr("التركيز", "Focus")} className="grid grid-cols-3 gap-2">{FOCUSES.map((f) => (
              <button key={f} type="button" role="radio" aria-checked={focus === f} onClick={() => setFocus(f)} className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 text-sm font-extrabold leading-tight transition active:scale-95 ${focus === f ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line bg-white text-ink-soft"}`}><Icon name={FOCUS_LABEL[f].icon} size={22} />{tr(FOCUS_LABEL[f].ar, FOCUS_LABEL[f].en)}</button>
            ))}</div>
          </div>
          {focus && (
            <div className="fade-up" key={focus}>
              <span className="label">{tr("تحدي التركيز كل يوم", "Your focus challenge each day")}</span>
              <ol className="divide-y divide-line rounded-2xl border border-line">{d.plans[focus].map((x) => (
                <li key={x.date} className="flex items-center gap-3 px-3 py-2 text-sm"><span className="w-24 shrink-0 font-bold text-ink-soft">{day(x.date)}</span><span className="font-extrabold leading-snug">{lang === "ar" ? x.title_ar : x.title_en}</span></li>
              ))}</ol>
              <p className="muted mt-2">{tr("ومعه تحديان متنوعان كل يوم كالمعتاد.", "Plus two mixed challenges a day, as usual.")}</p>
            </div>
          )}
          <button className="btn-primary w-full" disabled={!focus || !!busy} onClick={() => answer("accept")}>{busy === "accept" ? <Spinner size={18} /> : <Icon name="check" size={18} />}{tr("ابدأ أسبوعي القادم", "Start my next week")}</button>
          <button className="btn-ghost w-full" disabled={!!busy} onClick={() => answer("decline")}>{busy === "decline" ? <Spinner size={18} /> : null}{tr("ليس هذا الأسبوع", "Not this week")}</button>
        </div>
      )}
    </Sheet>
  );
}
