"use client";
import { useState } from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import { Spinner } from "./ui";
import { useApp } from "./AppProvider";
import { MEAL_TAGS } from "@/data/ingredients";
import type { MealRow } from "@/server/meals";

export function TagChips({ tags, max = 3 }: { tags: string[]; max?: number }) {
  const { tr } = useApp();
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.slice(0, max).map((t) => {
        const d = MEAL_TAGS.find((x) => x.key === t);
        return d ? <span key={t} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[.6875rem] font-bold text-brand-700">{tr(d.ar, d.en)}</span> : null;
      })}
    </div>
  );
}

/** Illustrative photo of a catalogue meal. Meals added later have none: the space simply disappears. */
export function MealPhoto({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const [gone, setGone] = useState(false);
  if (gone) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/food/${id}.webp`} alt={name} width={440} height={440} loading="lazy" decoding="async" onError={() => setGone(true)} className={`bg-brand-50 object-cover ${className}`} />;
}

export function MealCard({ meal, fav, onFav, label, missing, eaten, onEat, eatBusy }: { meal: MealRow; fav?: boolean; onFav?: (id: string) => void; label?: string; missing?: string; /** Today's plan: this meal was confirmed as eaten. */ eaten?: boolean; onEat?: () => void; eatBusy?: boolean }) {
  const { tr, lang } = useApp();
  return (
    <article className="card relative !p-0">
      <Link href={`/meals/${meal.id}`} className="block">
        <MealPhoto id={meal.id} name={tr(meal.name_ar, meal.name_en)} className="aspect-[16/9] w-full rounded-t-(--radius-card)" />
        <div className="space-y-2.5 p-4">
          <div className="flex flex-wrap gap-1.5">
            {label && <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-extrabold text-brand-800">{label}</span>}
            {meal.cuisine === "egyptian" && <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-extrabold text-brand-800">{tr("مصر", "Egypt")}</span>}
            {meal.cuisine === "international" && meal.origin_ar && <span className="inline-block rounded-full bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-600">{tr(meal.origin_ar, meal.origin_en ?? "")}</span>}
          </div>
          <h3 className="text-base font-extrabold leading-snug">{tr(meal.name_ar, meal.name_en)}</h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold text-ink-soft">
            <span className="inline-flex items-center gap-1"><Icon name="clock" size={15} />{meal.time_min} {tr("د", "min")}</span>
            <span className="inline-flex items-center gap-1"><Icon name="flame" size={15} className="text-sun-500" />{meal.calories} {tr("سعرة", "kcal")}</span>
            <span className="inline-flex items-center gap-1"><Icon name="bolt" size={15} className="text-brand-600" />{meal.protein_g} {tr("جم بروتين", "g protein")}</span>
          </div>
          <p className="line-clamp-2 text-sm font-semibold text-ink"><span className="text-ink-soft">{tr("المكونات: ", "Ingredients: ")}</span>{(lang !== "ar" && meal.ingredients_en ? meal.ingredients_en : meal.ingredients).map((i) => tr(i.item, i.item)).join(tr("، ", ", "))}</p>
          {missing && <p className="rounded-xl bg-sun-50 px-3 py-2 text-sm font-bold text-sun-600">{tr("ينقصك: ", "You need: ")}{missing}</p>}
          <p className="muted line-clamp-2">{tr(meal.why_ar, meal.why_en)}</p>
          <TagChips tags={meal.tags} />
        </div>
      </Link>
      {onEat && (
        <div className="px-4 pb-4">
          <button className={eaten ? "btn-soft w-full" : "btn-primary w-full"} onClick={onEat} disabled={eatBusy} aria-pressed={!!eaten}>
            {eatBusy ? <Spinner size={18} /> : <Icon name="check" size={18} />}{eaten ? tr("تم تسجيلها (اضغط للتراجع)", "Logged (tap to undo)") : tr("أكلتها", "I ate it")}
          </button>
        </div>
      )}
      {onFav && (
        <button onClick={() => onFav(meal.id)} aria-pressed={!!fav} aria-label={tr("حفظ في المفضلة", "Save to favourites")} className="absolute end-3 top-3 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card shadow-sm transition active:scale-90">
          <Icon name="heart" size={22} filled={fav} className={fav ? "text-rose-600" : "text-ink-soft"} />
        </button>
      )}
    </article>
  );
}
