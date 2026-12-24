"use client";
import { Icon } from "./Icon";
import { useApp } from "./AppProvider";
import { BADGES } from "@/data/badges";

const TYPE_ICON: Record<string, string> = {
  water: "drop", steps: "steps", walk: "steps", sleep: "moon", no_sugar: "shield", no_soda: "shield", vegetables: "leaf", fruit: "carrot",
  no_late_food: "clock", custom: "sparkles", no_fried: "flame", stretch: "sparkles", mindful: "heart", protein: "utensils",
};
const TYPE_TONE: Record<string, string> = { water: "bg-sky-50 text-sky-600", sleep: "bg-indigo-50 text-indigo-600", steps: "bg-brand-50 text-brand-600", walk: "bg-brand-50 text-brand-600" };

export type ChallengeItem = { id: string; status: "assigned" | "completed"; type: string; title_ar: string; title_en: string };

export function ChallengeCard({ c, onDone, onSwap, canSwap, busy }: { c: ChallengeItem; onDone: (id: string) => void; onSwap?: (id: string) => void; canSwap?: boolean; busy?: boolean }) {
  const { tr, lang } = useApp();
  const done = c.status === "completed";
  return (
    <div className={`card-row !min-h-16 ${done ? "!border-brand-200 !bg-brand-50/70" : ""}`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${done ? "bg-brand-100 text-brand-700" : TYPE_TONE[c.type] ?? "bg-sun-50 text-sun-600"}`}>
        <Icon name={TYPE_ICON[c.type] ?? "star"} size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`font-extrabold leading-snug ${done ? "text-brand-800" : ""}`}>{tr(c.title_ar, c.title_en)}</p>
        {done && <p className="text-xs font-bold text-brand-700">{tr("أحسنت! تم الإنجاز", "Done, well done!")}</p>}
      </div>
      {!done && canSwap && onSwap && c.type !== "custom" && (
        <button className="btn-ghost btn-sm !px-2.5" onClick={() => onSwap(c.id)} disabled={busy} aria-label={tr("تبديل التحدي", "Swap challenge")} title={tr("تبديل التحدي (مرة واحدة يوميًا)", "Swap (once a day)")}>
          <Icon name="swap" size={20} />
        </button>
      )}
      <button
        onClick={() => !done && onDone(c.id)}
        disabled={done || busy}
        aria-label={done ? tr("منجز", "Completed") : tr("تم", "Mark done")}
        aria-pressed={done}
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${done ? "pop border-brand-600 bg-brand-600 text-white" : "border-brand-300 bg-card text-brand-600 hover:bg-brand-50"}`}
      >
        <Icon name="check" size={26} />
      </button>
    </div>
  );
}

/** One easy challenge, big and alone: the first thing a new or returning person sees. */
export function FirstChallenge({ c, back, best, onDone, onMore }: { c: ChallengeItem; back: boolean; best: number; onDone: (id: string) => void; onMore: () => void }) {
  const { tr } = useApp();
  return (
    <section className="card-hero space-y-4" aria-labelledby="first-ch">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15"><Icon name={TYPE_ICON[c.type] ?? "star"} size={30} /></span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-brand-100">{back ? tr("أهلًا برجوعك. ابدأ من جديد بتحدٍّ سهل", "Welcome back. Start fresh with an easy one") : tr("أول تحدٍّ لك", "Your first challenge")}</p>
          <h2 id="first-ch" className="text-2xl font-extrabold leading-snug">{tr(c.title_ar, c.title_en)}</h2>
        </div>
      </div>
      <button className="btn w-full !bg-white !text-brand-800" onClick={() => onDone(c.id)}><Icon name="check" size={22} />{tr("عملتها", "I did it")}</button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-brand-100">
        <span>{back && best > 1 ? tr(`أطول سلسلة لك: ${best} يومًا، ولسه محفوظة`, `Your best streak, ${best} days, is still saved`) : tr("ضغطة واحدة، ويومك محسوب", "One tap, and today counts")}</span>
        <button className="min-h-10 underline underline-offset-4" onClick={onMore}>{tr("تحديات تانية", "Other challenges")}</button>
      </div>
    </section>
  );
}

export function BadgeGrid({ earned }: { earned: { badge_key: string }[] }) {
  const { tr, lang } = useApp();
  const have = new Set(earned.map((b) => b.badge_key));
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {BADGES.map((b) => {
        const on = have.has(b.key);
        return (
          <div key={b.key} className={`rounded-2xl border p-3 text-center ${on ? "border-sun-100 bg-sun-50" : "border-line bg-card opacity-70"}`}>
            <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${on ? "bg-sun-400 text-white" : "bg-canvas text-ink-soft"}`}>
              <Icon name={on ? b.icon : "lock"} size={24} />
            </span>
            <p className="mt-2 text-sm font-extrabold">{tr(b.ar, b.en)}</p>
            <p className="text-xs text-ink-soft">{tr(b.desc_ar, b.desc_en)}</p>
            {!on && <p className="sr-only">{tr("لم يُكتسب بعد", "Not earned yet")}</p>}
          </div>
        );
      })}
    </div>
  );
}
