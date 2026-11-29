"use client";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { ShareLink } from "./ShareLink";
import { PlusBadge } from "./Plus";

/**
 * Where the person is in the current 7-day cycle. A cycle is seven days of challenges in a row; once it is complete the next
 * cycle starts again from zero (the streak itself keeps counting). Today's day only counts once it is actually done.
 */
export function weekCycle(streak: number, doneToday: boolean): { done: number; complete: boolean; weeks: number; fresh: boolean } {
  const weeks = Math.floor(Math.max(0, streak) / 7);
  const rem = Math.max(0, streak) % 7;
  if (streak > 0 && rem === 0) return doneToday ? { done: 7, complete: true, weeks, fresh: false } : { done: 0, complete: false, weeks, fresh: true };
  return { done: rem, complete: false, weeks, fresh: false };
}

export function WeeklyCard({ streak, doneToday }: { streak: number; doneToday: boolean }) {
  const { tr, me } = useApp();
  const c = weekCycle(streak, doneToday);
  const plus = !!me?.balances?.planActive;
  return (
    <section className={`card space-y-3 ${plus ? "!border-sun-400 bg-gradient-to-br from-sun-50 via-white to-sun-100" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="h2 flex flex-wrap items-center gap-2">{tr("أسبوعي", "My week")}{plus && <><bdi dir="ltr" className="text-sm font-bold text-ink-soft">@{me?.profile.username}</bdi><PlusBadge /></>}</h2>
        {c.weeks > 0 && <span className="rounded-full bg-sun-50 px-3 py-1 text-xs font-extrabold text-sun-600">{tr(`أسابيع مكتملة: ${c.weeks}`, `Weeks completed: ${c.weeks}`)}</span>}
      </div>
      <div className="flex items-center justify-between gap-2" aria-label={tr(`${c.done} من 7 أيام`, `${c.done} of 7 days`)}>
        {Array.from({ length: 7 }, (_, i) => i < c.done).map((on, i) => <span key={i} className={`flex h-9 w-9 items-center justify-center rounded-full ${on ? "bg-sun-400 text-white" : "bg-brand-50 text-brand-200"}`}>{on ? <Icon name="check" size={18} /> : <span className="h-2 w-2 rounded-full bg-current" />}</span>)}
      </div>
      <p className="muted">{c.complete ? tr("أكملت أسبوعًا كاملًا، 7 من 7. بكرة يبدأ أسبوع جديد من الأول.", "A full week, 7 of 7. A new week starts from zero tomorrow.") : c.fresh ? tr("أكملت أسبوعًا كاملًا! ابدأ أسبوعًا جديدًا اليوم: 0 من 7.", "You finished a full week! Start a new one today: 0 of 7.") : tr(`${c.done} من 7 أيام التزام متتالي في أسبوعك الحالي.`, `${c.done} of 7 days in a row in your current week.`)}</p>
      <ShareLink
        label={tr("شارك رابط التطبيق", "Share the app link")}
        text={tr(`${c.complete ? 7 : c.done} من 7 أيام التزام متتالي مع Healthy، تطبيق صحي لبايونيرز Pi. افتحه من Pi Browser:`, `${c.complete ? 7 : c.done} of 7 days in a row with Healthy, a health app for Pi Pioneers. Open it in Pi Browser:`)}
      />
    </section>
  );
}
