import { arCount, arDays } from "./arabic";
import type { Lang } from "./lang";
import { zhNotify } from "@/i18n/zh-notify";
/** Daily reminder rules (pure, unit-tested). */
export type ReminderInput = { lastCompletedDate: string | null; today: string; streak: number; lang: Lang };

/** Remind only people who have not completed a challenge today (their own local date). */
export const needsReminder = (lastCompletedDate: string | null, today: string) => lastCompletedDate !== today;

/** Streak lengths worth celebrating (and worth a nudge the day before). */
export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;

/** Deterministic pick: the same person gets the same line on a given day, different people and days get different lines. A missing seed gives the first (original) line. */
const pick = <T,>(arr: readonly T[], seed?: number): T => arr[Math.abs(Math.trunc(seed ?? 0)) % arr.length];

/** Stable small number from text (username + date) so wording rotates without storing anything. */
export function seedOf(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export function reminderText({ streak, lang, seed }: Pick<ReminderInput, "streak" | "lang"> & { seed?: number }): { title: string; body: string } {
  const ar = lang === "ar";
  if (streak > 0 && (STREAK_MILESTONES as readonly number[]).includes(streak + 1)) {
    const n = streak + 1;
    return ar
      ? { title: `تحدٍّ واحد يوصلك إلى ${arDays(n, true)}`, body: `سلسلتك ${arDays(streak)}. أنجز تحدي اليوم وسجّل رقمًا جديدًا.` }
      : { title: `One challenge to reach ${n} days`, body: `You're on a ${streak}-day streak. Finish today's challenge and hit a new mark.` };
  }
  if (ar) {
    return streak > 0
      ? pick([
          { title: `سلسلتك ${arDays(streak)}`, body: "تحدٍّ واحد صغير يحافظ عليها. خدها الآن." },
          { title: `حافظ على سلسلتك: ${arDays(streak)}`, body: "دقيقة واحدة وتحدٍّ صغير يكفيان لتكمل اليوم." },
          { title: "لا تكسر السلسلة", body: `وصلت ${arDays(streak)}. تحدي اليوم سهل، ابدأ الآن.` },
        ], seed)
      : pick([
          { title: "تحدي اليوم في انتظارك", body: "ابدأ بتحدٍّ صغير النهارده، دقيقة واحدة تكفي." },
          { title: "ابدأ سلسلة جديدة اليوم", body: "أنجز تحدّيًا واحدًا فقط، والباقي أسهل." },
          { title: "وقتك الآن", body: "تحدٍّ لدقيقة يفتح لك يومًا صحيًا." },
        ], seed);
  }
  return streak > 0
    ? pick([
        { title: `Your ${streak}-day streak`, body: "One quick challenge keeps it going. Do it now." },
        { title: `Keep your ${streak}-day streak alive`, body: "One small challenge is all it takes to finish today." },
        { title: "Don't break the chain", body: `You're at ${streak} days. Today's challenge is easy, start now.` },
      ], seed)
    : pick([
        { title: "Today's challenge is waiting", body: "Start with one small challenge. A minute is enough." },
        { title: "Start a new streak today", body: "Finish just one challenge, the rest gets easier." },
        { title: "Your moment", body: "A one-minute challenge opens a healthy day." },
      ], seed);
}

export type DaySnapshot = {
  /** Calorie target for the day, or null when the profile is incomplete. */
  target: number | null;
  /** Protein target in grams (null when there is no calorie target). */
  proteinTarget: number | null;
  /** What the person has logged today. */
  eatenKcal: number;
  eatenProtein: number;
  entries: number;
};

const nf = (n: number, ar: boolean) => (ar ? n.toLocaleString("ar-EG") : String(n));

/**
 * The reminder built from the person's real day: what is left of their calories and protein, or a nudge to log
 * their first meal. Never shames: going over the target, or nothing to say, falls back to the plain challenge text.
 */
export function smartReminderText(i: { streak: number; lang: Lang; day: DaySnapshot | null; seed?: number }): { title: string; body: string } {
  const base = reminderText({ streak: i.streak, lang: i.lang, seed: i.seed });
  const d = i.day;
  if (!d || !d.target) return base;
  const ar = i.lang === "ar";
  const left = Math.round(d.target - d.eatenKcal);
  const protLeft = d.proteinTarget ? Math.round(d.proteinTarget - d.eatenProtein) : 0;
  if (d.entries === 0) {
    return ar
      ? pick([
          { title: "لسه مسجّلتش أكلك النهارده", body: "سجّل أول وجبة في ثواني وشوف فاضلك كام. وتحدي اليوم في انتظارك." },
          { title: "ماذا أكلت اليوم؟", body: "سجّل وجبتك الأولى في ثواني وتابع سعراتك. وتحدي اليوم ينتظرك." },
          { title: "يومك بلا تسجيل بعد", body: "وجبة واحدة تسجّلها تفتح لك الأرقام كلها. وتحدي اليوم ينتظرك." },
        ], i.seed)
      : pick([
          { title: "You haven't logged any food yet", body: "Log your first meal in seconds and see what's left. Today's challenge is waiting too." },
          { title: "What did you eat today?", body: "Log your first meal in seconds and track your calories. Today's challenge is waiting too." },
          { title: "Nothing logged yet today", body: "One logged meal opens up all your numbers. Today's challenge is waiting too." },
        ], i.seed);
  }
  if (left < 150) return base; // reached the goal (or past it): no numbers, just the challenge
  const protPart = protLeft >= 15;
  if (ar) {
    return {
      title: `فاضلك ${nf(Math.round(left / 10) * 10, true)} سعر النهارده`,
      body: protPart
        ? pick([`وفاضل ${nf(protLeft, true)} جم بروتين. وجبة غنية بالبروتين تكمّل يومك، وتحدي اليوم في انتظارك.`, `ينقصك ${nf(protLeft, true)} جم بروتين. بيض أو زبادي أو فراخ يكمّلونها، وتحدي اليوم ينتظرك.`], i.seed)
        : pick(["وجبة خفيفة تكمّل يومك، وتحدي اليوم في انتظارك.", "سناك خفيف يكفي، وتحدي اليوم ينتظرك."], i.seed),
    };
  }
  return {
    title: `${Math.round(left / 10) * 10} kcal left today`,
    body: protPart
      ? pick([`And ${protLeft} g of protein to go. A protein-rich meal rounds off your day. Today's challenge is waiting too.`, `${protLeft} g of protein to go. Eggs, yogurt or chicken will cover it. Today's challenge is waiting too.`], i.seed)
      : pick(["A light meal rounds off your day. Today's challenge is waiting too.", "A light snack is enough. Today's challenge is waiting too."], i.seed),
  };
}

/** Notice for a monthly plan that ends soon. */
export function expiryText({ daysLeft, lang }: { daysLeft: number; lang: Lang }): { title: string; body: string } {
  const d = Math.max(0, daysLeft);
  if (lang === "ar") return { title: d <= 1 ? "خطتك تنتهي غدًا" : `خطتك تنتهي بعد ${arDays(d, true)}`, body: "جدّد من صفحة الباقات للحفاظ على طلبات Healthy AI ونظامك الأسبوعي." };
  return { title: d <= 1 ? "Your plan ends tomorrow" : `Your plan ends in ${d} days`, body: "Renew from the Pricing page to keep your Healthy AI requests and weekly plan." };
}

/** Celebration when a streak reaches a milestone. `record` = it is also the person's longest streak so far. */
export function streakMilestoneText({ days, record, lang }: { days: number; record: boolean; lang: Lang }): { title: string; body: string } {
  if (lang === "ar") return { title: `${days <= 10 ? `${days} أيام متتالية` : `${days} يومًا متتاليًا`}`, body: record ? "رقم قياسي جديد لك، أحسنت وواصل" : "إنجاز رائع، أحسنت وواصل" };
  return { title: `${days} days in a row`, body: record ? "A new personal record. Well done, keep going." : "Great work. Well done, keep going." };
}

/** Celebration when the weekly group challenge is finished (7 check-ins). */
export function groupFinishText({ lang }: { lang: Lang }): { title: string; body: string } {
  return lang === "ar"
    ? { title: "أنهيت تحدي الأسبوع", body: "٧ أيام كاملة مع المجتمع، وحصلت على شارة المنهي" }
    : { title: "You finished the weekly challenge", body: "7 full days with the community. You earned the finisher badge." };
}

/** A friend or fellow Pioneer cheered the person's day. */
export function cheerText({ from, lang }: { from: string; lang: Lang }): { title: string; body: string } {
  return lang === "ar"
    ? { title: `${from} شجّعك`, body: "تشجيع على التزامك اليوم، كمّل بنفس الحماس" }
    : { title: `${from} cheered you on`, body: "Encouragement for your effort today. Keep it up." };
}
/** The duo partner finished today's challenge and the person has not yet. */
export function duoTurnText({ partner, lang }: { partner: string; lang: Lang }): { title: string; body: string } {
  return lang === "ar"
    ? { title: `${partner} أنجز تحدي اليوم`, body: "دورك الآن، تحدٍّ واحد صغير يكمل سلسلتكما" }
    : { title: `${partner} finished today's challenge`, body: "Your turn: one small challenge keeps your shared streak going." };
}
/** A friendly one-tap reminder from the duo partner. */
export function duoNudgeText({ partner, lang }: { partner: string; lang: Lang }): { title: string; body: string } {
  return lang === "ar"
    ? { title: `${partner} ينتظرك`, body: "تذكير لطيف: أنجز تحدي اليوم وكمّلوا سلسلتكما معًا" }
    : { title: `${partner} is waiting for you`, body: "A friendly nudge: finish today's challenge and keep your shared streak." };
}

/** A friend accepted the invite. */
export function duoJoinedText({ partner, lang }: { partner: string; lang: Lang }): { title: string; body: string } {
  return lang === "ar"
    ? { title: `${partner} قبل دعوتك`, body: "بدأ تحدي السبعة أيام بينكما. أنجز تحدي اليوم وابدآ السلسلة" }
    : { title: `${partner} accepted your invite`, body: "Your 7-day challenge has started. Finish today's challenge to begin your shared streak." };
}

/** The duo renewed itself for another week because both friends took part. */
export function duoRenewText({ partner, week, lang }: { partner: string; week: number; lang: Lang }): { title: string; body: string } {
  return lang === "ar"
    ? { title: `تحديك مع ${partner} تجدّد`, body: `بدأ أسبوعكما رقم ${week}، وسلسلتكما مستمرة. أنجز تحدي اليوم` }
    : { title: `Your challenge with ${partner} renewed`, body: `Week ${week} has started and your shared streak continues. Finish today's challenge.` };
}

/** New-person journey: the daily reminder is replaced on day 1, 3 and 7 after signing up by a line that fits where they are. */
export const LIFECYCLE_DAYS = [1, 3, 7] as const;
export function lifecycleText({ day, streak, hasFood, lang }: { day: number; streak: number; hasFood: boolean; lang: Lang }): { title: string; body: string } | null {
  const ar = lang === "ar";
  if (day === 1) return hasFood
    ? (ar ? { title: "يومك الثاني مع Healthy", body: "وجبة واحدة تسجّلها اليوم تثبّت عادتك. كمّل." } : { title: "Day two with Healthy", body: "One logged meal today builds the habit. Keep going." })
    : (ar ? { title: "سجّل أول وجبة في ثواني", body: "اختر من الكتالوج أو صوّر طبقك، وشوف فاضلك كام سعرة اليوم." } : { title: "Log your first meal in seconds", body: "Pick from the catalogue or snap your plate and see what is left today." });
  if (day === 3) return streak >= 2
    ? (ar ? { title: `سلسلتك ${arDays(streak)}`, body: "ثلاثة أيام من الالتزام. أي فعل صغير اليوم يكمّلها." } : { title: `Your ${streak}-day streak`, body: "Three days in. Any small action today keeps it going." })
    : (ar ? { title: "ابدأ سلسلتك اليوم", body: "كوب مياه أو وجبة مسجّلة أو تحدٍّ صغير يكفي لتبدأ." } : { title: "Start your streak today", body: "A glass of water, a logged meal or one small challenge is enough." });
  if (day === 7) return ar
    ? { title: "أسبوعك الأول مع Healthy", body: "افتح تقدّمي وشوف أسبوعك، وادعُ صديقًا ليكمل معك." }
    : { title: "Your first week with Healthy", body: "Open My progress to see your week, and invite a friend to join you." };
  return null;
}

/** Evening nudge for a streak that is still alive but has nothing done today. Kind wording, no blame. */
export function streakRiskText({ streak, lang }: { streak: number; lang: Lang }): { title: string; body: string } {
  return lang === "ar"
    ? { title: `سلسلتك ${arDays(streak)} تنتظرك`, body: "أي فعل صغير يكمّلها: كوب مياه، أو وجبة تسجّلها، أو تحدٍّ واحد." }
    : { title: `Your ${streak}-day streak is waiting`, body: "Any small action keeps it going: a glass of water, a logged meal or one challenge." };
}

export type WeekSummary = { activeDays: number; challenges: number; foodDays: number; weightDelta: number | null; towardGoal: boolean; streak: number };
/** Sunday summary of the week that just ended (numbers only; a weight change is mentioned only when it moves toward the goal). */
export function weeklyText(w: WeekSummary, lang: Lang): { title: string; body: string } {
  const parts: string[] = [];
  if (lang === "ar") {
    parts.push(`${arDays(w.activeDays)} نشاط`);
    if (w.challenges > 0) parts.push(arCount(w.challenges, ["تحدٍّ واحد", "تحديان", "تحديات", "تحديًا"]));
    if (w.foodDays > 0) parts.push(`${arDays(w.foodDays)} تسجيل أكل`);
    if (w.weightDelta !== null && w.towardGoal && Math.abs(w.weightDelta) >= 0.1) parts.push(`الوزن ${w.weightDelta > 0 ? "+" : "-"}${Math.abs(w.weightDelta).toFixed(1)} كجم`);
    return { title: "أسبوعك مع Healthy", body: parts.join(" · ") };
  }
  parts.push(`${w.activeDays} active ${w.activeDays === 1 ? "day" : "days"}`);
  if (w.challenges > 0) parts.push(`${w.challenges} ${w.challenges === 1 ? "challenge" : "challenges"}`);
  if (w.foodDays > 0) parts.push(`${w.foodDays} ${w.foodDays === 1 ? "day" : "days"} of food logging`);
  if (w.weightDelta !== null && w.towardGoal && Math.abs(w.weightDelta) >= 0.1) parts.push(`weight ${w.weightDelta > 0 ? "+" : "-"}${Math.abs(w.weightDelta).toFixed(1)} kg`);
  return { title: "Your week with Healthy", body: parts.join(" · ") };
}

/** A few hours after signing up, for people who have not logged a meal or finished a challenge yet: one small, concrete first step. */
export function welcomeNudgeText(lang: Lang): { title: string; body: string } {
  return lang === "ar"
    ? { title: "سجّل أول وجبة في ١٠ ثواني", body: "اختر من ٢٢٦ وجبة أو صوّر طبقك، وشوف سعراتك فورًا" }
    : { title: "Log your first meal in 10 seconds", body: "Pick from 226 meals or snap your plate and see your calories right away." };
}

/** For someone who has been away for a week or more: no lost streak, no blame, one easy thing. */
export function comebackText({ lang, seed }: { lang: Lang; seed?: number }): { title: string; body: string } {
  return lang === "ar"
    ? pick([{ title: "بداية جديدة بضغطة واحدة", body: "تحدٍّ سهل واحد اليوم، ومش مطلوب تعوّض اللي فات. شاراتك وأطول سلسلة لك محفوظة." }, { title: "كمّل من حيث توقفت", body: "اشرب كوب مياه واضغط مرة واحدة، ويومك محسوب." }], seed)
    : pick([{ title: "A fresh start is one tap away", body: "One easy challenge today, nothing to catch up on. Your badges and best streak are still here." }, { title: "Pick up where you left off", body: "Drink a glass of water, tap once, and today counts." }], seed);
}

/** Every notice is written in Arabic and English; Simplified Chinese is the English line looked up in the notice dictionary. */
export function inLang(lang: Lang, t: { title: string; body: string }): { title: string; body: string } {
  return lang === "zh" ? { title: zhNotify(t.title), body: zhNotify(t.body) } : t;
}
