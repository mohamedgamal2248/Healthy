"use client";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import { useApp, type Balances } from "@/components/AppProvider";
import { Gate, PageSkeleton, Spinner } from "@/components/ui";
import { CalorieCard, FoodTile, MacroRings, WeekStrip } from "@/components/Rings";
import { useRouter } from "next/navigation";
import { SurpriseCard } from "@/components/SurpriseCard";
import { QuickProfile } from "@/components/QuickProfile";
import { ChallengeCard, FirstChallenge, type ChallengeItem } from "@/components/Challenge";
import { MealCard } from "@/components/MealCard";
import { CreditBalance, ResumePayment, type UnfinishedPurchase } from "@/components/Domain";
import { Icon } from "@/components/Icon";
import { QuickStart } from "@/components/QuickStart";
import { NextWeekCard, type WeekOffer } from "@/components/NextWeek";
import { BADGES } from "@/data/badges";
import type { MealRow } from "@/server/meals";

type RecentFood = { id: string; name: string; name_ar?: string; name_en?: string; calories: number; protein_g: number; source: "meal" | "scan" | "manual"; estimated: boolean };

type Today = {
  date: string; challenges: ChallengeItem[]; swapUsed: boolean; streak: { current: number; longest: number; total: number; frozen?: boolean; freezeReady?: boolean }; completedToday: number;
  meals: { breakfast: (MealRow & { servings?: number }) | null; lunch: (MealRow & { servings?: number }) | null; dinner: (MealRow & { servings?: number }) | null }; mealsFromPlan?: boolean; snacks?: { id: string | null; name_ar: string; name_en: string; servings: number; calories: number; protein_g: number }[]; eaten?: Record<string, string>; badges: { badge_key: string }[]; favourites: string[];
  reminder: "none" | "morning" | "inactive"; balances: Balances | null; profileReady: boolean;
  starter: { rewarded: boolean; reward: number };
  food?: { calories: number; target: number | null; entries: number; totals: { calories: number; protein_g: number; carbs_g: number; fat_g: number }; targets: { protein: number; carbs: number; fat: number } | null; recent: RecentFood[] };
  nextWeek?: WeekOffer | null;
  week?: { date: string; challenge: boolean; food: boolean }[];
  checklist: { profile: boolean; challenge: boolean; coach: boolean };
  community: { title_ar: string; title_en: string; members: number; checkedToday: number; joined: boolean; myDays: number; checkedMe?: boolean } | null;
  unfinished?: UnfinishedPurchase | null;
};

/** Which challenge to offer someone who is just starting (or coming back): the one that takes the least. */
const EASY = ["water", "mindful", "stretch", "fruit", "vegetables", "walk", "no_soda", "no_sugar"];
const easiest = (list: ChallengeItem[]) => [...list].sort((a, b) => (EASY.indexOf(a.type) + 1 || 99) - (EASY.indexOf(b.type) + 1 || 99))[0];

/** The weekly group challenge, joined and checked right here with one tap. */
function GroupCard({ c, onChanged }: { c: NonNullable<Today["community"]>; onChanged: () => void }) {
  const { tr, toast, errMsg } = useApp();
  const [busy, setBusy] = useState(false);
  const act = async () => {
    setBusy(true);
    try {
      if (!c.joined) await api("/community/join", { body: {} });
      await api("/community/checkin", { body: {} }); // joining counts today as well: one tap, one day done
      toast(tr("تم تسجيل يومك في تحدي المجموعة", "Your day in the group challenge is counted"), "ok");
      onChanged();
    } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  return (
    <section className="card-row !min-h-16 !border-sun-100 !bg-sun-50/60">
      <Link href="/community" className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sun-500 text-white"><Icon name="users" size={22} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-extrabold text-sun-600">{tr("تحدي الأسبوع الجماعي", "Weekly group challenge")}</span>
          <span className="block font-extrabold leading-snug">{tr(c.title_ar, c.title_en)}</span>
          <span className="muted block">{c.joined ? tr(`أنت في اليوم ${c.myDays} من ٧`, `You're at day ${c.myDays} of 7`) : tr("اعملها النهارده وانضم بضغطة", "Did it today? Join with one tap")}{c.members >= 5 ? ` · ${tr(`${c.members} بايونير`, `${c.members} pioneers`)}` : ""}</span>
        </span>
      </Link>
      <button onClick={act} disabled={busy || c.checkedMe} aria-pressed={!!c.checkedMe} aria-label={c.checkedMe ? tr("تم اليوم", "Done today") : c.joined ? tr("سجّل اليوم", "Check in today") : tr("انضم وسجّل اليوم", "Join and check in today")} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${c.checkedMe ? "border-sun-500 bg-sun-500 text-white" : "border-sun-400 bg-card text-sun-600"}`}>{busy ? <Spinner size={18} /> : <Icon name="check" size={26} />}</button>
    </section>
  );
}

function TodayInner() {
  const { tr, toast, errMsg, lang, me } = useApp();
  const { data: d, setData: setD, reload: load } = useGet<Today>("/today", (e) => toast(errMsg(e), "err"));
  // Plan meals count in the diary only after the person confirms them: "I ate it" adds the meal with its planned portion, and tapping again undoes it.
  const [eatBusy, setEatBusy] = useState<string | null>(null);
  const eatKey = (id: string | null, name: string) => id ?? name;
  const toggleEaten = async (key: string, id: string | null, slot: { name_ar: string; name_en: string; servings: number; calories: number; protein_g: number }) => {
    if (!d) return;
    setEatBusy(key);
    try {
      const entryId = d.eaten?.[key];
      if (entryId) await api("/food", { method: "DELETE", body: { id: entryId } });
      else {
        try { await api("/food", { body: { source: "meal", mealId: id, portion: slot.servings } }); }
        catch { await api("/food", { body: { source: "manual", name: (tr(slot.name_ar, slot.name_en)) || slot.name_en, calories: slot.calories, protein_g: slot.protein_g } }); } // a meal that is not in the catalogue is logged by its planned numbers
      }
      load();
      window.dispatchEvent(new Event("healthy:refresh"));
    } catch (e) { toast(errMsg(e), "err"); } finally { setEatBusy(null); }
  };
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [askGoal, setAskGoal] = useState(false);
  const router = useRouter();

  if (!d) return <PageSkeleton />;

  // Instant check-off: the UI updates immediately; the server confirms in the background and we reconcile.
  const done = async (id: string) => {
    const first = d.completedToday === 0;
    setD({
      ...d,
      challenges: d.challenges.map((c) => (c.id === id ? { ...c, status: "completed" as const } : c)),
      completedToday: d.completedToday + 1,
      streak: first ? { ...d.streak, current: d.streak.current + 1, longest: Math.max(d.streak.longest, d.streak.current + 1), total: d.streak.total + 1 } : { ...d.streak, total: d.streak.total + 1 },
    });
    try {
      const r = await api<{ newBadges: string[]; starterReward?: boolean; referralReward?: boolean; plusTrial?: boolean }>("/challenges/complete", { body: { id } });
      if (r.referralReward) toast(tr("مكافأة الدعوة: حصلت على طلب AI مجاني", "Invite reward: you earned a free AI request"), "ok");
      if (r.plusTrial) setTimeout(() => toast(tr("وكمان ٧ أيام Healthy Plus مجانًا: الخطة والتقرير والإحصائيات", "And 7 free days of Healthy Plus: plan, report and insights"), "ok"), 1800);
      if (r.starterReward) toast(tr(`مبروك! كسبت ${d.starter.reward} كريدت لـ Healthy AI`, `Congrats! You earned ${d.starter.reward} AI requests`), "ok");
      r.newBadges.forEach((k) => { const b = BADGES.find((x) => x.key === k); if (b) toast(tr(`شارة جديدة: ${b.ar}`, `New badge: ${b.en}`), "ok"); });
      load();
    } catch (e) { toast(errMsg(e), "err"); load(); }
  };
  const swap = async (id: string) => {
    setBusy(true);
    try { await api("/challenges/swap", { body: { id } }); await load(); toast(tr("تم تبديل التحدي", "Challenge swapped"), "ok"); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const fav = async (id: string) => {
    const was = d.favourites.includes(id);
    setD({ ...d, favourites: was ? d.favourites.filter((x) => x !== id) : [...d.favourites, id] });
    try { await api("/favourites", { body: { type: "meal", id } }); } catch (e) { toast(errMsg(e), "err"); load(); }
  };

  const allDone = d.challenges.length > 0 && d.completedToday === d.challenges.length;
  const slots: ["breakfast" | "lunch" | "dinner", string][] = [["breakfast", tr("فطار", "Breakfast")], ["lunch", tr("غدا", "Lunch")], ["dinner", tr("عشا", "Dinner")]];

  // Someone who has never finished a challenge, or is back after a break, sees ONE easy challenge first. The rest is one tap away.
  const never = d.streak.total === 0 && d.streak.longest === 0;
  const back = !never && d.reminder === "inactive" && d.streak.current === 0;
  const single = !showAll && d.completedToday === 0 && (never || back) ? easiest(d.challenges) : null;
  const needsGoal = !d.profileReady;

  return (
    <div className="space-y-4 py-5">
      <ResumePayment u={d.unfinished} />

      {/* 1 · Today's challenges: the first thing on the screen */}
      {single ? (
        <FirstChallenge c={single} back={back} best={d.streak.longest} onDone={done} onMore={() => setShowAll(true)} />
      ) : (
        <section aria-labelledby="ch">
          <div className="mb-2.5 flex items-end justify-between gap-3">
            <div>
              <h2 id="ch" className="h2">{tr("تحدي اليوم", "Today's challenges")}</h2>
              <p className="muted">{allDone ? tr("أنجزت كل تحديات اليوم. شاطر!", "All of today's challenges are done. Great job!") : tr("أي فعل صغير يحافظ على سلسلتك: تحدٍّ، أو وجبة تسجّلها، أو كوب مياه", "Any small action keeps your streak: a challenge, a logged meal or a glass of water")}</p>
            </div>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-extrabold text-brand-800 tabular-nums">{d.completedToday}/{d.challenges.length}</span>
          </div>
          <div className="space-y-2">
            {d.challenges.map((c) => (<ChallengeCard key={c.id} c={c} onDone={done} onSwap={swap} canSwap={!d.swapUsed} busy={busy} />))}
          </div>
          <p className="muted mt-2">{d.swapUsed ? tr("استخدمت تبديل اليوم.", "You used today's swap.") : tr("تقدر تبدّل تحديًا واحدًا اليوم.", "You can swap one challenge today.")}</p>
        </section>
      )}

      {/* 2 · After the first success: two questions, then everything else opens */}
      {needsGoal && (d.completedToday > 0 || !never || askGoal ? <QuickProfile onDone={load} /> : (
        <button type="button" onClick={() => setAskGoal(true)} className="card-row w-full text-start"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon name="user" size={20} /></span><span className="min-w-0 flex-1 text-sm font-extrabold">{tr("حدّد هدفك (١٥ ثانية)", "Set your goal (15 seconds)")}</span><Icon name="chevronR" size={18} className="text-ink-soft rtl:rotate-180" /></button>
      ))}

      {d.community && <GroupCard c={d.community} onChanged={load} />}

      {!never && d.week && <WeekStrip week={d.week} today={d.date} streak={d.streak.current} frozen={d.streak.frozen} freezeReady={d.streak.freezeReady} />}

      {d.nextWeek && <NextWeekCard offer={d.nextWeek} onAnswered={load} />}

      {/* 3 · Food today */}
      {d.food && (
        <div className="space-y-2.5">
          <CalorieCard totals={d.food.totals} target={d.food.target} entries={d.food.entries} onAdd={() => router.push("/diary?add=meals")} />
          {d.food.entries > 0 && <Link href="/diary" aria-label={tr("افتح يومي", "Open My day")} className="block"><MacroRings totals={d.food.totals} targets={d.food.targets} estimated /></Link>}
          {d.profileReady && d.food.target == null && <Link href="/profile" className="card-row"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon name="scale" size={20} /></span><span className="min-w-0 flex-1 text-sm font-extrabold">{tr("أضف طولك ووزنك لهدف سعراتك اليومي", "Add your height and weight for a daily calorie goal")}</span><Icon name="chevronR" size={18} className="text-ink-soft rtl:rotate-180" /></Link>}
        </div>
      )}

      {/* 4 · Everything you can earn, in one card */}
      <QuickStart>
        {!d.starter.rewarded && me?.profile.kyc_verified ? (
          <div className="flex min-h-11 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sun-500 text-white"><Icon name="bolt" size={22} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold leading-snug">{tr(`٧ أيام متتالية: ${d.starter.reward} كريدت AI وأسبوع Plus مجانًا`, `7 days in a row: ${d.starter.reward} AI credits and a free week of Plus`)}</p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sun-100"><div className="h-full rounded-full bg-sun-500 transition-all" style={{ width: `${Math.min(100, (d.streak.current / 7) * 100)}%` }} /></div>
            </div>
            <span className="text-sm font-extrabold tabular-nums" dir="ltr">{Math.min(d.streak.current, 7)}/7</span>
          </div>
        ) : null}
      </QuickStart>

      <SurpriseCard />

      {/* Today's plan meals and the rest, always visible at the bottom */}
      <div className="space-y-5">
          <section aria-labelledby="ml">
            <div className="mb-3 flex items-end justify-between"><h2 id="ml" className="h2">{d.mealsFromPlan ? tr("وجبات خطتك اليوم", "Today's meals from your plan") : tr("وجبات اليوم", "Meals of the day")}</h2><Link href={d.mealsFromPlan ? "/plan" : "/meals"} className="text-sm font-extrabold text-brand-700">{d.mealsFromPlan ? tr("خطتي الأسبوعية", "My weekly plan") : tr("كل الوجبات", "All meals")}</Link></div>
            <div className="grid gap-4 md:grid-cols-3">
              {slots.map(([k, label]) => d.meals[k] ? <MealCard key={k} meal={d.meals[k]!} label={d.mealsFromPlan && d.meals[k]!.servings ? `${label} · ${tr("حصة", "portion")} ×${d.meals[k]!.servings}` : label} fav={d.favourites.includes(d.meals[k]!.id)} onFav={fav} {...(d.mealsFromPlan && d.meals[k]!.servings ? { eaten: !!d.eaten?.[d.meals[k]!.id], eatBusy: eatBusy === d.meals[k]!.id, onEat: () => toggleEaten(d.meals[k]!.id, d.meals[k]!.id, { name_ar: d.meals[k]!.name_ar, name_en: d.meals[k]!.name_en, servings: d.meals[k]!.servings ?? 1, calories: d.meals[k]!.calories, protein_g: d.meals[k]!.protein_g }) } : {})} /> : null)}
            </div>
            {d.snacks && d.snacks.length > 0 && (
              <div className="mt-3 rounded-2xl border border-line bg-card px-3 py-2">
                <p className="text-xs font-extrabold text-ink-soft">{tr("سناك اليوم", "Today's snacks")}</p>
                <ul className="divide-y divide-line">
                  {d.snacks.map((s, i) => (
                    <li key={`${s.id ?? s.name_en}-${i}`} className="flex items-center gap-2 py-1.5 text-sm">
                      <Icon name="leaf" size={15} className="shrink-0 text-brand-600" />
                      <span className="min-w-0 flex-1 truncate font-bold">{tr(s.name_ar, s.name_en)}</span>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-ink-soft">{s.calories} {tr("سعرة", "kcal")} · {Math.round(s.protein_g)} {tr("جم", "g")}</span>
                      <button className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${s.id && d.eaten?.[s.id] ? "border-brand-600 bg-brand-600 text-white" : "border-brand-300 text-transparent"}`} onClick={() => toggleEaten(eatKey(s.id, s.name_en), s.id, s)} disabled={eatBusy === eatKey(s.id, s.name_en)} aria-pressed={!!(s.id && d.eaten?.[s.id])} aria-label={tr(`سجّلت ${s.name_ar}`, `I ate ${s.name_en}`)}>{eatBusy === eatKey(s.id, s.name_en) ? <Spinner size={14} /> : <Icon name="check" size={16} />}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {me?.profile.kyc_verified && d.balances && <CreditBalance b={d.balances} />}

          <Link href="/progress" className="card-row"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sun-50 text-sun-600"><Icon name="trophy" size={22} /></span><span className="flex-1 font-extrabold">{tr(`شاراتك (${d.badges.length}/${BADGES.length})`, `Your badges (${d.badges.length}/${BADGES.length})`)}</span><Icon name={tr("chevronL", "chevronR")} size={20} className="text-ink-soft" /></Link>
      </div>
    </div>
  );
}

export default function TodayPage() {
  return <Gate><TodayInner /></Gate>;
}
