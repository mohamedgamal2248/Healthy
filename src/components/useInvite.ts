"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { inviteUrl } from "@/config/invite";
import { copyText, shareLink } from "@/lib/share";
import { useApp } from "./AppProvider";

/** One invite for the whole app: a link to a 7-day challenge together. The server gives back the open invite when there is one. */
export function useInvite(after?: () => void) {
  const { tr, toast, errMsg } = useApp();
  const [busy, setBusy] = useState(false);
  const copied = () => toast(tr("تم نسخ رابط الدعوة", "Invite link copied"), "ok");
  const failed = () => toast(tr("تعذّرت المشاركة. انسخ الرابط الظاهر وأرسله لصديقك.", "Could not share. Copy the link shown here and send it to your friend."), "err");
  const share = async (code: string) => {
    const r = await shareLink(tr("تعال نكمل تحدي ٧ أيام مع بعض على Healthy", "Join me for a 7-day challenge on Healthy"), inviteUrl(code));
    if (r === "copied") copied(); else if (r === "failed") failed();
  };
  const copy = async (code: string) => { if (await copyText(inviteUrl(code))) copied(); else failed(); };
  const invite = async () => {
    setBusy(true);
    try { const { code } = await api<{ code: string }>("/duo", { body: {} }); after?.(); await share(code); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  return { invite, share, copy, busy };
}
