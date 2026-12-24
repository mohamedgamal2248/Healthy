"use client";
import type { ReactNode } from "react";
import { useApp } from "./AppProvider";

export function LegalPage({ kind }: { kind: "terms" | "privacy" }) {
  const { tr, me } = useApp();
  const provider = me?.aiProvider ?? "Meta";
  const H = ({ children }: { children: ReactNode }) => <h2 className="h2 mb-1 mt-6">{children}</h2>;
  const P = ({ children }: { children: ReactNode }) => <p className="muted !text-base leading-relaxed">{children}</p>;
  return (
    <div className="mx-auto max-w-2xl py-6">
      <h1 className="h1 mb-1">{kind === "terms" ? tr("الشروط والأحكام", "Terms of Use") : tr("سياسة الخصوصية", "Privacy Policy")}</h1>
      <p className="muted">{tr("آخر تحديث: ديسمبر 2026", "Last updated: December 2026")}</p>
      {kind === "terms" ? (
        <>
          <H>{tr("ما هي الخدمة", "The service")}</H>
          <P>{tr("Healthy تطبيق لتحديات صحية يومية ووجبات وذكاء اصطناعي ونظام غذائي، لمستخدمي Pi. المحتوى إرشادات غذائية ونمط حياة عامة، وليس تشخيصًا طبيًا أو بديلًا عن استشارة الطبيب.", "Healthy offers daily health challenges, meals, Healthy AI and diet plans for Pi users. Content is general nutrition and lifestyle guidance, not a medical diagnosis or a substitute for a doctor.")}</P>
          <H>{tr("الحساب", "Your account")}</H>
          <P>{tr("الدخول بحساب Pi فقط. بعض الميزات (الشراء وAI والمجتمع) تتطلب تسجيل الدخول بحساب Pi. أنت مسؤول عن نشاط حسابك.", "Sign-in is with your Pi account only. Some features (purchases, Healthy AI, community) require signing in with your Pi account. You are responsible for activity on your account.")}</P>
          <H>{tr("المدفوعات", "Payments")}</H>
          <P>{tr("المدفوعات بعملة Pi من محفظتك إلى التطبيق مقابل خدمة رقمية (طلبات ذكاء اصطناعي، خطة أسبوعية أو شهرية). السعر يُعرض بعملة Pi فقط قبل التأكيد، ويُقرَّب لرقم صحيح ويُثبَّت 30 دقيقة عند الشراء. الخطة الشهرية دفعة واحدة لمدة 30 يومًا وبدون تجديد تلقائي. كريدت الباقات لا ينتهي، وكريدت الخطة ينتهي بنهايتها. لا يوجد سحب أو تحويل Pi بين المستخدمين.", "Payments are in Pi from your wallet to the app for a digital service (AI requests, weekly or monthly plan). Prices are shown in Pi only before you confirm, rounded to a whole Pi and locked for 30 minutes at purchase. The monthly plan is a single payment for 30 days with no automatic renewal. Pack credits never expire; plan credits expire with the plan. There are no withdrawals or Pi transfers between users.")}</P>
          <H>{tr("الاستخدام العادل", "Fair use")}</H>
          <P>{tr("لا حدّ على عدد طلبات الذكاء الاصطناعي المدفوعة: رصيد الكريدت هو الحد. نحتفظ بحق تقييد أي استخدام مسيء أو آلي، ونوقف مؤقتًا من تتكرر لديه محاولات فاشلة كثيرة في وقت قصير. الطلبات الفاشلة أو المرفوضة يُعاد كريدتها تلقائيًا.", "There is no cap on paid AI requests: your credit balance is the limit. We may restrict abusive or automated use, and we pause people whose attempts fail many times in a short while. Failed or refused requests are refunded automatically.")}</P>
          <H>{tr("حدود المسؤولية", "Limits")}</H>
          <P>{tr("الخدمة مقدّمة كما هي. لا نضمن نتائج صحية. استشر طبيبك قبل أي تغيير غذائي أو رياضي، خصوصًا مع السكري أو الضغط أو الحمل.", "The service is provided as is. We do not guarantee health outcomes. Consult your doctor before any dietary or exercise change, especially with diabetes, hypertension or pregnancy.")}</P>
        </>
      ) : (
        <>
          <H>{tr("ما نجمعه", "What we collect")}</H>
          <P>{tr("اسم مستخدم Pi، وحالة التوثيق، وتواريخ دخولك وفتحك للتطبيق، والدولة التي تتصل منها (تُستنتج من الاتصال ولا نحفظ عنوان IP نفسه) لفهم الاستخدام وتحسين الوجبات لكل بلد. وما تدخله بنفسك: العمر والنوع والوزن والطول والهدف ومستوى النشاط والحالات الصحية التي تختار إعلانها، وسجل الوزن والعادات، واشتراك التنبيهات على جهازك إن فعّلته، والتحديات المنجزة، واختيارك لخطة الأسبوع التالي بعد تحدي ٧ أيام، وموافقتك على الذكاء الاصطناعي، والوصفات والطلبات من Healthy AI.", "Your Pi username and verification status; the dates you sign in or open the app, and the country you connect from (derived from the connection; we do not store your IP address), to understand usage and tailor meals to each country; and what you enter yourself: age, sex, weight, height, goal, activity level, any health conditions you choose to declare, weight and habit logs, your device's notification subscription if you turn reminders on, completed challenges, your choice for the next week after a 7-day challenge, your agreement to AI use, and Healthy AI requests and results.")}</P>
          <H>{tr("كيف نستخدمها", "How we use it")}</H>
          <P>{tr("لتخصيص الأهداف والنظام الغذائي والتحديات، ولتشغيل الدفع والكريدت، ولمنع الاستغلال. لا نبيع بياناتك.", "To personalise goals, plans and challenges, to run payments and credits, and to prevent abuse. We do not sell your data.")}</P>
          <P>{tr("لو توقفت عملية دفع، نحفظ الخطوة التي توقفت عندها ورسالة الخطأ وإصدار المتصفح لمدة 90 يومًا لإصلاح المشكلة. لا نحفظ عبارة مرور محفظتك ولا نطلبها أبدًا.", "If a payment stops, we keep the step where it stopped, the error message and the browser version for 90 days to fix the problem. We never store or ask for your wallet passphrase.")}</P>
          <H>{tr("الذكاء الاصطناعي", "AI")}</H>
          <P>{tr(`لا يُرسل أي شيء إلى مزوّد الذكاء الاصطناعي (${provider}) قبل أن نعرض لك ما يُرسل وتوافق. بعد الموافقة نرسل نص طلبك (أو الصورة)، وهدفك، والتفضيلات التي أضفتها: حساسية الأكل والأكل المكروه وعدد الأشخاص ومستوى التمرين والأدوات والمفاصل التي تريحها. ولطلبات الأكل والأسئلة نرسل هدف السعرات وإجمالي سعرات وبروتين اليوم. ولملخص التقرير الأسبوعي نرسل أرقام أسبوعك مثل أيام التسجيل والتحديات ومتوسط السعرات والمياه. لا نرسل اسمك أو عمرك أو نوعك أو وزنك أو طولك أو مدفوعاتك.`, `Nothing is sent to the AI provider (${provider}) before we show you what is sent and you agree. After that we send your request text (or photo), your goal and the preferences you added: food allergies, dislikes, household size, fitness level, equipment and joints to go easy on. For food requests and questions we also send your calorie goal and today's calorie and protein totals. For the weekly report summary we send your week in numbers, such as days logged, challenges, average calories and water. We do not send your name, age, sex, weight, height or payments.`)}</P>
          <P>{tr("الحالات الصحية التي تعلنها (سكري أو ضغط أو حمل) وتغيّر وزنك الأسبوعي بالكيلو لا تُرسل إلا لو فعّلت ذلك بنفسك. لو لم تفعّله وكنت أعلنت حالة، نضيف تعليمات عامة بأن يكون الاقتراح معتدلًا، بدون ذكر السبب. ولو عمرك أقل من ١٨ سنة أو أعلنت الحمل نطلب حصة طبيعية غير مصغّرة، بدون ذكر السبب أيضًا. يمكنك تغيير اختيارك أو سحب الموافقة من ملفك في أي وقت.", "Conditions you declare (diabetes, hypertension, pregnancy) and your weekly weight change in kg are sent only if you turn that on. If you leave it off and declared a condition, we add a general instruction to keep the suggestion gentle, without the reason. If you are under 18 or declared pregnancy we ask for a normal, not reduced, portion, also without the reason. You can change this or withdraw your agreement in your profile at any time.")}</P>
          <P>{tr("صورة الوجبة تُرسل للتقدير فقط ولا نحفظها، ونحفظ النتيجة النصية في مكتبتك. قد يُستخدم البحث على الويب لطبق غير مألوف. نحتفظ بنتائج مخزّنة مؤقتًا بدون اسمك لتقليل التكلفة.", "A meal photo is sent only to produce the estimate and is not stored by us; the text result is saved to your library. Web search may be used for unfamiliar dishes. Results are cached without your name to reduce cost.")}</P>
          <H>{tr("خصوصية بياناتك الصحية", "Health data privacy")}</H>
          <P>{tr("وزنك وحالتك الصحية ونظامك الغذائي تظهر لك وحدك. لا تظهر في المجتمع ولا في لوحة المتصدرين ولا في الوصفات المشاركة ولا للإدارة (إجماليات فقط).", "Your weight, conditions and diet plans are visible only to you. They never appear in the community, leaderboards, shared recipes or to admins (aggregate totals only).")}</P>
          <H>{tr("حقوقك", "Your rights")}</H>
          <P>{tr("من صفحة ملفي الصحي يمكنك تحميل بياناتك أو حذف حسابك وبياناتك. سجلات الدفع والكريدت تبقى كسجل مالي بدون بيانات شخصية.", "From your health profile page you can download your data or delete your account and data. Payment and credit records remain as a financial record without personal data.")}</P>
        </>
      )}
    </div>
  );
}
