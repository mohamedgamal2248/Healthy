"use client";
import { openPiShare } from "./pi-client";

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/** Copy that also works where the clipboard API is blocked (embedded pages, older web views). */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the older way */ }
  const el = document.createElement("textarea");
  el.value = text; el.readOnly = true; el.style.cssText = "position:fixed;top:0;opacity:0";
  document.body.append(el);
  try { el.select(); el.setSelectionRange(0, text.length); return document.execCommand("copy"); } catch { return false; } finally { el.remove(); }
}

/** Share a text and a link: Pi Browser's own dialog, then the device's share sheet, then copying. Says what really happened. */
export async function shareLink(text: string, url: string): Promise<ShareResult> {
  if (openPiShare("Healthy", `${text}\n${url}`)) return "shared";
  if (typeof navigator.share === "function") {
    try { await navigator.share({ title: "Healthy", text, url }); return "shared"; }
    catch (e) { if ((e as Error)?.name === "AbortError") return "cancelled"; /* not allowed here: copy instead */ }
  }
  return (await copyText(`${text} ${url}`)) ? "copied" : "failed";
}
