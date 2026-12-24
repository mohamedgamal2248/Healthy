"use client";
import Link from "next/link";
import { Icon } from "./Icon";
import { useApp } from "./AppProvider";
import { SampleWeek } from "./SampleWeek";
import { PricingGrid, type PriceItem } from "./Pricing";
import { Spinner, DevLogin } from "./ui";
import type { MealSeed } from "@/data/meals";
import type { ChallengeSeed } from "@/data/challenges";
import type { SampleWeek as SampleWeekData } from "@/server/sample-week";
import { PLUS_TRIAL_DAYS } from "@/config/pricing";

export function Landing({ items, trial, meal, challenge, sample, mealCount }: { items: PriceItem[]; trial: number; meal: Pick<MealSeed, "name_ar" | "name_en" | "calories" | "protein_g">; challenge: ChallengeSeed; sample: SampleWeekData; mealCount: number }) {
  const { tr, lang, me, signIn, signingIn, devSignIn } = useApp();
  const plus = items.find((i) => i.key === "plan_monthly");
  const week = items.find((i) => i.key === "plan_weekly");
  const steps = [
    { icon: "check", ar: "تحدي كل يوم", en: "A challenge every day", d_ar: "٣ تحديات صغيرة تبني عادة صحية وتحافظ على سلسلتك.", d_en: "Three small challenges that build habits and keep your streak alive." },
    { icon: "utensils", ar: "وجبات مصرية رخيصة", en: "Affordable meals", d_ar: "فطار وغدا وعشا من فول وعدس وبيض وقريش، بالسعرات والبروتين.", d_en: "Breakfast, lunch and dinner from foul, lentils, eggs and cottage cheese, with calories and protein." },
    { icon: "sparkles", ar: "Healthy AI", en: "Healthy AI", d_ar: "اطلب وجبة أو تمرينًا أو تحدي ٧ أيام واحصل على إجابة كاملة تناسبك بطلب واحد.", d_en: "Ask for a meal, a workout or a 7-day challenge and get a complete, personal answer for 1 request." },
    { icon: "plan", ar: "نظام غذائي شخصي", en: "A personal diet plan", d_ar: "خطة أسبوعية من ملفك الصحي تتجدد مع وزنك.", d_en: "A weekly plan from your own profile that updates with your weight." },
  ];
  return (
    <div>
      <section className="relative -mx-4 overflow-hidden bg-gradient-to-b from-brand-100 via-brand-50 to-canvas px-4 pb-10 pt-8 sm:pt-14">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-sm font-extrabold text-brand-700 shadow-sm"><Icon name="shieldCheck" size={16} />{tr("لبايونيرز Pi", "For Pi Pioneers")}</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.25] text-brand-900 sm:text-5xl">{tr("صحتك تبدأ بتحدي صغير كل يوم", "Your health starts with one small challenge a day")}</h1>
            <p className="mt-4 max-w-xl text-lg font-semibold text-ink-soft">{tr("تحديات يومية، وجبات صحية من مكونات رخيصة، وHealthy AI ونظام غذائي شخصي. ادفع بـ Pi فقط لما تحتاج الخدمات المدفوعة.", "Daily challenges, healthy meals from affordable ingredients, Healthy AI for meals, workouts and challenges, and a personal diet plan. Pay with Pi only when you want the paid services.")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {me ? (
                <Link href="/today" className="btn-primary"><Icon name="home" />{tr("كمّل تحدي اليوم", "Continue today")}</Link>
              ) : (
                <button className="btn-primary" onClick={signIn} disabled={signingIn}>{signingIn ? <Spinner /> : <Icon name="pi" />}{tr("ابدأ بتسجيل الدخول بـ Pi", "Start with Pi sign-in")}</button>
              )}
              <a href="#pricing" className="btn-soft">{tr("الأسعار", "Pricing")}</a>
            </div>
            {!me && <div className="mt-3"><DevLogin onLogin={devSignIn} /></div>}
            <p className="mt-3 text-sm font-semibold text-ink-soft">{tr("تسجيل الدخول بحساب Pi فقط، بدون إيميل أو كلمة مرور. من متصفح عادي ستؤكد الدخول داخل Pi Browser ثم تعود هنا.", "Sign-in is with your Pi account only: no email, no password. From a regular browser you confirm in Pi Browser, then come back here.")}</p>
          </div>

          <div className="mx-auto w-full max-w-md">
            <article className="card overflow-hidden !p-0 shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/foul-balady-640.webp" srcSet="/foul-balady-640.webp 640w, /foul-balady-1200.webp 1200w" sizes="(min-width: 480px) 448px, 100vw" width={640} height={480} fetchPriority="high" alt={tr("طبق فول مدمس بالليمون ورغيف عيش بلدي", "A bowl of foul medames with lemon and a baladi loaf")} className="aspect-[4/3] w-full object-cover" />
              <div className="space-y-2 p-4">
                <p className="text-xs font-extrabold text-brand-700">{tr("فطار مألوف، بأرقام واضحة", "A familiar breakfast, with clear numbers")}</p>
                <p className="text-lg font-extrabold leading-snug">{tr(meal.name_ar, meal.name_en)}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold text-ink-soft">
                  <span className="inline-flex items-center gap-1"><Icon name="flame" size={15} className="text-sun-500" />{lang === "ar" ? meal.calories.toLocaleString("ar-EG") : meal.calories} {tr("سعرة", "kcal")}</span>
                  <span className="inline-flex items-center gap-1"><Icon name="bolt" size={15} className="text-brand-600" />{lang === "ar" ? meal.protein_g.toLocaleString("ar-EG") : meal.protein_g} {tr("جم بروتين", "g protein")}</span>
                </div>
                <a href="#sample-week" className="flex min-h-11 items-center justify-between gap-2 border-t border-line pt-2 text-sm font-extrabold text-brand-700">{tr("شاهده داخل خطة أسبوع كاملة", "See it inside a full week's plan")}<Icon name="chevronD" size={18} /></a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="sample-week" className="mx-auto max-w-6xl scroll-mt-20 py-10">
        <div className="mx-auto mb-6 max-w-2xl text-center">
          <h2 className="h1">{tr("التحدي اليومي مجاني. الخطة الأسبوعية في Healthy Plus", "The daily challenge is free. The weekly plan is Healthy Plus")}</h2>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
          <div className="space-y-4">
            <div className="card">
              <p className="text-sm font-extrabold text-ink-soft">{tr("مجانًا، كل يوم", "Free, every day")}</p>
              <ul className="mt-3 space-y-2 text-sm font-semibold">
                {[tr(`٣ تحديات صغيرة، مثل: ${challenge.title_ar}`, `Three small challenges, like: ${challenge.title_en}`), tr(`${mealCount.toLocaleString("ar-EG")} وجبة بالسعرات والبروتين والخطوات`, `${mealCount} meals with calories, protein and steps`), tr("يوميات الأكل وتتبّع المياه والوزن", "Food diary, water and weight tracking")].map((b) => <li key={b} className="flex gap-2"><Icon name="check" size={16} className="mt-1 shrink-0 text-brand-600" />{b}</li>)}
              </ul>
            </div>
            <div className="card !border-sun-400 bg-gradient-to-br from-sun-50 to-card">
              <p className="text-sm font-extrabold text-sun-600">Healthy Plus</p>
              <ul className="mt-3 space-y-2 text-sm font-semibold">
                {[tr("وجبات ٧ أيام على مقاس هدفك وجسمك", "Seven days of meals sized to your goal and body"), tr("قائمة مشتريات جاهزة لكل أسبوع", "A ready shopping list for each week"), tr(`${plus?.credits.toLocaleString("ar-EG") ?? "٦٠"} طلب Healthy AI وتقرير أسبوعي`, `${plus?.credits ?? 60} Healthy AI requests and a weekly report`)].map((b) => <li key={b} className="flex gap-2"><Icon name="check" size={16} className="mt-1 shrink-0 text-sun-600" />{b}</li>)}
              </ul>
              {plus && <p className="mt-4 text-2xl font-extrabold tabular-nums">{plus.pricePi} Pi <span className="text-sm font-bold text-ink-soft">/ {tr("٣٠ يومًا، دفعة واحدة", "30 days, one payment")}</span></p>}
              {week && <p className="muted mt-1">{tr(`أو أسبوع واحد بـ ${week.pricePi} Pi`, `Or one week for ${week.pricePi} Pi`)}</p>}
              <p className="muted mt-2">{tr(`أكمل تحدي ٧ أيام وجرّبه ${PLUS_TRIAL_DAYS.toLocaleString("ar-EG")} أيام مجانًا.`, `Finish the 7-day challenge and try it free for ${PLUS_TRIAL_DAYS} days.`)}</p>
            </div>
          </div>
          <SampleWeek week={sample} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl py-10">
        <h2 className="h1 mb-6 text-center">{tr("كيف يعمل صحتي؟", "How Healthy works")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.icon} className="card">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Icon name={s.icon} size={26} /></span>
              <p className="mt-3 text-xs font-extrabold text-brand-600">{tr(`الخطوة ${i + 1}`, `Step ${i + 1}`)}</p>
              <h3 className="text-lg font-extrabold">{tr(s.ar, s.en)}</h3>
              <p className="muted mt-1">{tr(s.d_ar, s.d_en)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 py-10">
        <h2 className="h1 text-center">{tr("الأسعار", "Pricing")}</h2>
        <p className="muted mx-auto mb-8 mt-2 max-w-xl text-center">{tr("الخدمات تُدفع من محفظتك إلى التطبيق مباشرة وتُفعّل فورًا بعد التحقق. لا توجد اشتراكات تتجدد تلقائيًا.", "Services are paid from your wallet straight to the app and activate right after verification. Nothing renews automatically.")}</p>
        <PricingGrid items={items} trial={trial} />
        <div className="mt-6 text-center"><Link href="/pricing" className="btn-soft">{tr("تفاصيل الباقات", "Plan details")}<Icon name="arrowL" size={18} className="rtl:hidden" /></Link></div>
      </section>

      <p className="mx-auto max-w-2xl border-t border-line py-6 text-center text-xs font-semibold text-ink-soft">{tr("نصائح غذائية عامة، وليست تشخيصًا طبيًا أو بديلًا عن استشارة الطبيب", "General nutrition guidance, not a medical diagnosis or a substitute for consulting a doctor.")}</p>
    </div>
  );
}
