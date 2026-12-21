"use client";
import { useCallback, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { Notice, Sheet, Spinner } from "./ui";

/** What goes to the AI provider and what never does. The one place this is written, used by the sheet and the profile. */
export function AiDataLists() {
  const { tr } = useApp();
  const sent = [
    tr("نص طلبك أو سؤالك، والصورة لو اخترت تصوير وجبة أو مكونات", "Your request or question, and the photo if you scan a meal or ingredients"),
    tr("هدفك (تخسيس، عضلات، ثبات)", "Your goal (lose, gain, maintain)"),
    tr("تفضيلاتك لو أضفتها: حساسية الأكل، أكل لا تحبه، عدد الأشخاص، مستوى التمرين، الأدوات، والمفاصل التي تريحها", "Preferences you added: food allergies, dislikes, household size, fitness level, equipment and joints to go easy on"),
    tr("هدف سعراتك وإجمالي سعرات وبروتين اليوم، في طلبات الأكل والأسئلة", "Your calorie goal and today's calorie and protein totals, for food requests and questions"),
    tr("أرقام أسبوعك (أيام التسجيل والتحديات والمياه) في ملخص التقرير الأسبوعي لمشتركي Plus", "Your week in numbers (days logged, challenges, water) for the Plus weekly report summary"),
  ];
  const never = [
    tr("اسم مستخدم Pi أو محفظتك أو مدفوعاتك", "Your Pi username, wallet or payments"),
    tr("عمرك أو نوعك أو وزنك أو طولك", "Your age, sex, weight or height"),
  ];
  return (
    <div className="space-y-3 text-sm font-semibold">
      <div><p className="label">{tr("يُرسل مع الطلب", "Sent with a request")}</p><ul className="space-y-1.5">{sent.map((x) => <li key={x} className="flex gap-2"><Icon name="send" size={15} className="mt-1 shrink-0 text-brand-600" /><span>{x}</span></li>)}</ul></div>
      <div><p className="label">{tr("لا يُرسل أبدًا", "Never sent")}</p><ul className="space-y-1.5">{never.map((x) => <li key={x} className="flex gap-2"><Icon name="lock" size={15} className="mt-1 shrink-0 text-ink-soft" /><span>{x}</span></li>)}</ul></div>
    </div>
  );
}

/** Off by default. Without it the provider only gets a general "keep it gentle" instruction and never learns why. */
export function ShareHealthToggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { tr } = useApp();
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-brand-50/50 p-3">
      <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-brand-600" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-sm"><span className="block font-extrabold">{tr("استخدم حالاتي الصحية في الطلبات (اختياري)", "Use my health conditions in requests (optional)")}</span>
        <span className="block font-semibold text-ink-soft">{tr("يشمل السكري أو الضغط أو الحمل لو أعلنتها، وتغيّر وزنك الأسبوعي بالكيلو في التقرير. لو أوقفته، نرسل فقط تعليمات عامة بأن يكون الاقتراح معتدلًا بدون ذكر السبب، والتنبيهات تظهر لك داخل التطبيق.", "Covers diabetes, hypertension or pregnancy if you declared them, and your weekly weight change in kg for the report. When off, we only ask for a gentle suggestion without saying why, and the cautions still show inside the app.")}</span></span>
    </label>
  );
}

/**
 * `ask()` resolves true when the person has agreed (now or before). Call it before anything is sent; render `sheet` once.
 * `note` is the small line for send buttons that opens the same explanation at any time.
 */
export function useAiConsent(): { ask: () => Promise<boolean>; sheet: ReactNode; note: ReactNode } {
  const { tr, me, refresh, toast, errMsg } = useApp();
  const agreed = !!me?.profile.ai_consent_at;
  const provider = me?.aiProvider ?? "Meta";
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const answer = useRef<((v: boolean) => void) | null>(null);

  const ask = useCallback(() => {
    if (agreed) return Promise.resolve(true);
    setShare(false); setAsking(true); setOpen(true);
    return new Promise<boolean>((res) => { answer.current?.(false); answer.current = res; });
  }, [agreed]);
  const close = (v: boolean) => { setOpen(false); setAsking(false); answer.current?.(v); answer.current = null; };
  const accept = async () => {
    setBusy(true);
    try {
      await api("/me", { method: "PATCH", body: { ai_consent: true, ai_share_health: share } });
      await refresh();
      close(true);
    } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };

  const sheet = (
    <Sheet open={open} onClose={busy ? () => {} : () => close(false)} title={asking ? tr("قبل أول طلب لـ Healthy AI", "Before your first AI request") : tr("ما الذي يُرسل للذكاء الاصطناعي؟", "What is sent to the AI?")}>
      <div className="space-y-4">
        <p className="font-semibold">{tr(`الإجابات يكتبها نموذج ذكاء اصطناعي من شركة ${provider}. هذه هي البيانات التي تصل إليها:`, `Answers are written by an AI model from ${provider}. This is the information it receives:`)}</p>
        <AiDataLists />
        {asking ? (
          <>
            <ShareHealthToggle checked={share} onChange={setShare} disabled={busy} />
            <p className="muted">{tr("الموافقة مطلوبة لـ Healthy AI فقط. باقي التطبيق يعمل بدونها، ويمكنك سحبها من ملفك في أي وقت.", "This is needed only for Healthy AI. The rest of the app works without it, and you can withdraw it in your profile any time.")} <Link href="/privacy" className="underline">{tr("سياسة الخصوصية", "Privacy policy")}</Link></p>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn-ghost" onClick={() => close(false)} disabled={busy}>{tr("ليس الآن", "Not now")}</button>
              <button className="btn-primary" onClick={accept} disabled={busy}>{busy ? <Spinner size={18} /> : <Icon name="check" size={18} />}{tr("موافق، أكمل", "Agree and continue")}</button>
            </div>
          </>
        ) : (
          <>
            <Notice tone="info" icon="shieldCheck">{!agreed ? tr("لم توافق بعد، فلن يُرسل أي شيء.", "You haven't agreed yet, so nothing is sent.") : me?.profile.ai_share_health ? tr("اخترت استخدام حالاتك الصحية في الطلبات.", "You chose to use your health conditions in requests.") : tr("حالاتك الصحية لا تُرسل.", "Your health conditions are not sent.")}</Notice>
            <div className="grid grid-cols-2 gap-3"><Link href="/profile#ai-data" className="btn-soft">{tr("غيّر اختيارك", "Change this")}</Link><button className="btn-primary" onClick={() => close(false)}>{tr("تمام", "OK")}</button></div>
          </>
        )}
      </div>
    </Sheet>
  );
  const note = (
    <button type="button" className="mx-auto flex min-h-9 items-center justify-center gap-1.5 text-xs font-bold text-ink-soft underline" onClick={() => { setAsking(false); setOpen(true); }}>
      <Icon name="lock" size={14} />{tr("ما الذي يُرسل للذكاء الاصطناعي؟", "What is sent to the AI?")}
    </button>
  );
  return { ask, sheet, note };
}

/** Profile section: read what is sent, switch health details on or off, or withdraw the agreement. Saves right away. */
export function AiPrivacyCard() {
  const { tr, me, refresh, toast, errMsg } = useApp();
  const { ask, sheet } = useAiConsent();
  const [busy, setBusy] = useState(false);
  const p = me!.profile;
  const save = async (body: Record<string, boolean>, msg: string) => {
    setBusy(true);
    try { await api("/me", { method: "PATCH", body }); await refresh(); toast(msg, "ok"); } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  return (
    <section id="ai-data" className="card scroll-mt-24 space-y-4">
      <div><h2 className="h2">{tr("بياناتك والذكاء الاصطناعي", "Your data and the AI")}</h2><p className="muted mt-1">{tr(`تصل الطلبات إلى نموذج من شركة ${me?.aiProvider ?? "Meta"}. التغيير هنا يُحفظ فورًا.`, `Requests go to a model from ${me?.aiProvider ?? "Meta"}. Changes here are saved right away.`)}</p></div>
      <AiDataLists />
      {p.ai_consent_at ? (
        <>
          <ShareHealthToggle checked={!!p.ai_share_health} disabled={busy} onChange={(v) => save({ ai_share_health: v }, tr("تم الحفظ", "Saved"))} />
          <button className="btn-ghost w-full !text-rose-600" disabled={busy} onClick={() => save({ ai_consent: false }, tr("تم سحب الموافقة، ولن يُرسل أي شيء", "Withdrawn. Nothing will be sent"))}>{busy ? <Spinner size={18} /> : <Icon name="x" size={18} />}{tr("اسحب موافقتي على Healthy AI", "Withdraw my agreement to Healthy AI")}</button>
        </>
      ) : (
        <><Notice tone="info" icon="shieldCheck">{tr("لم توافق بعد، فلن يُرسل أي شيء.", "You haven't agreed yet, so nothing is sent.")}</Notice><button className="btn-soft w-full" onClick={() => ask()}>{tr("راجع ووافق", "Review and agree")}</button></>
      )}
      {sheet}
    </section>
  );
}
