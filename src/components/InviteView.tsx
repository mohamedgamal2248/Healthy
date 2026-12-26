"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { clearGetCache } from "@/lib/useGet";
import type { InviteInfo } from "@/server/duo";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { useInvite } from "./useInvite";
import { DevLogin, Spinner } from "./ui";

export function InviteView({ code, info }: { code: string; info: InviteInfo }) {
  const { tr, me, ready, signIn, signingIn, devSignIn, toast, errMsg } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { share, copy } = useInvite();
  const open = info.state === "open";
  const own = !!me && me.profile.username === info.inviter;

  // Kept until the person signs in, so the challenge starts by itself afterwards. Someone else's visit is counted once.
  useEffect(() => {
    if (!open || !ready || own) return;
    try { if (!me) localStorage.setItem("healthy.duo", code); } catch { /* storage can be blocked: the code can still be typed */ }
    api("/duo/opened", { body: { code } }).catch(() => {});
  }, [open, ready, own, me, code]);

  const accept = async () => {
    setBusy(true);
    try {
      await api("/duo/join", { body: { code } });
      try { localStorage.removeItem("healthy.duo"); } catch { /* nothing stored */ }
      clearGetCache();
      toast(tr("انضممت إلى تحدي صديقك لمدة 7 أيام", "You joined your friend's 7-day challenge"), "ok");
      router.push("/community");
    } catch (e) { toast(errMsg(e), "err"); setBusy(false); }
  };

  if (!open) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <h1 className="h1">{info.state === "expired" ? tr("انتهت هذه الدعوة", "This invite has expired") : tr("لم نجد هذه الدعوة", "We could not find this invite")}</h1>
        <p className="muted">{tr("اطلب من صديقك رابطًا جديدًا، أو ابدأ تحديك الآن وادعُه أنت.", "Ask your friend for a new link, or start your own challenge and invite them.")}</p>
        <Link href={me ? "/community" : "/"} className="btn-primary w-full">{me ? tr("افتح المجتمع", "Open Community") : tr("ابدأ مع Healthy", "Start with Healthy")}</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md space-y-4 py-6">
      <section className="card space-y-4 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-600 text-white"><Icon name="users" size={30} /></span>
        {own ? (
          <h1 className="h1">{tr("هذا رابط دعوتك", "This is your invite link")}</h1>
        ) : (
          <h1 className="h1 text-balance"><bdi dir="ltr">@{info.inviter}</bdi> {tr("يدعوك لتحدي ٧ أيام", "invited you to a 7-day challenge")}</h1>
        )}
        <ul className="space-y-2 text-start text-sm font-semibold">
          {[
            tr("تحدٍّ صغير واحد كل يوم، مثل شرب المياه أو مشي ١٠ دقائق", "One small challenge a day, like drinking water or a 10-minute walk"),
            tr("تبنيان سلسلة مشتركة ويشجّع كل منكما الآخر", "You build a shared streak and cheer each other on"),
            tr("مجاني بالكامل، ولا يرى صديقك بياناتك الصحية", "Completely free, and your friend never sees your health details"),
          ].map((t) => <li key={t} className="flex gap-2"><Icon name="check" size={18} className="mt-0.5 shrink-0 text-brand-600" />{t}</li>)}
        </ul>
        {!ready ? <div className="flex min-h-12 items-center justify-center"><Spinner /></div>
          : own ? (
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-soft" onClick={() => copy(code)}><Icon name="copy" size={18} />{tr("انسخ الرابط", "Copy link")}</button>
              <button className="btn-primary" onClick={() => share(code)}><Icon name="share" size={18} />{tr("شارك", "Share")}</button>
            </div>
          ) : me ? (
            <button className="btn-primary w-full" onClick={accept} disabled={busy}>{busy ? <Spinner size={18} /> : <Icon name="check" size={18} />}{tr("اقبل التحدي", "Accept the challenge")}</button>
          ) : (
            <>
              <button className="btn-primary w-full" onClick={signIn} disabled={signingIn}>{signingIn ? <Spinner size={18} /> : <Icon name="pi" />}{tr("ادخل بـ Pi واقبل التحدي", "Sign in with Pi and accept")}</button>
              <p className="muted">{tr("بحساب Pi فقط، بدون إيميل أو كلمة مرور.", "With your Pi account only: no email, no password.")}</p>
              <DevLogin onLogin={devSignIn} />
            </>
          )}
      </section>
      <p className="text-center text-sm font-bold text-ink-soft">{tr("رمز الدعوة", "Invite code")}: <span dir="ltr" className="select-all font-extrabold tracking-wider text-ink">{code}</span></p>
    </div>
  );
}
