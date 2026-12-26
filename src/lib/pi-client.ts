"use client";
// Pi SDK wrappers (client). All trust decisions happen on the server.
import { api } from "./api";
import type { ItemKey } from "@/config/pricing";

type PiPaymentDTO = { identifier: string; transaction?: { txid: string } | null };
type PiCallbacks = {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error, payment?: PiPaymentDTO) => void;
};
declare global {
  interface Window {
    Pi?: {
      init: (c: { version: string; sandbox?: boolean }) => void;
      authenticate: (scopes: string[], onIncomplete: (p: PiPaymentDTO) => void) => Promise<{ accessToken: string; user: { uid: string; username?: string } }>;
      openShareDialog?: (title: string, message: string) => void;
      createPayment: (data: { amount: number; memo: string; metadata: Record<string, unknown> }, cb: PiCallbacks) => void;
    };
  }
}

/** The Pi SDK script defines window.Pi in EVERY browser, but its wallet/auth only works inside Pi Browser (or the Sandbox). */
export const isPiBrowser = () => typeof navigator !== "undefined" && /PiBrowser/i.test(navigator.userAgent);
const inFrame = () => { try { return window.self !== window.top; } catch { return true; } };
/** Are we somewhere Pi's wallet/auth can work (Pi Browser, Pi Sandbox, an iframe hosted by Pi)? Does not need the SDK script to have loaded yet. */
export const inPiContext = () => typeof window !== "undefined" && (isPiBrowser() || process.env.NEXT_PUBLIC_PI_SANDBOX === "true" || inFrame());
/** True where Pi.authenticate / createPayment can actually be called. */
export const canUsePiSdk = () => typeof window !== "undefined" && !!window.Pi && inPiContext();
let inited = false;
function init() {
  if (inited || !window.Pi) return;
  window.Pi.init({ version: "2.0", sandbox: process.env.NEXT_PUBLIC_PI_SANDBOX === "true" });
  inited = true;
}

/** Pi Browser's own share dialog. False when it is not available here, so the caller can use another way. */
export function openPiShare(title: string, message: string): boolean {
  if (!isPiBrowser() || !window.Pi?.openShareDialog) return false;
  try { init(); window.Pi.openShareDialog(title, message); return true; } catch { return false; }
}

/** A payment left open by an earlier session: finish it on the server (which re-verifies everything). */
type Recovered = { result: "completed" | "cancelled"; item?: string } | undefined;
let pendingRecovery: Promise<Recovered> = Promise.resolve(undefined);
function recoverIncomplete(p: PiPaymentDTO) {
  // Server decides: complete it if the transaction exists, otherwise cancel the stuck payment.
  pendingRecovery = api("/payments/incomplete", { body: { paymentId: p.identifier } }).then((r) => r as Recovered, () => undefined);
}

/**
 * Ask for username + payments + in_app_notifications (lets Healthy reach the user in the Pi Notification Center).
 * If this Pi version does not accept the notifications scope, fall back to the scopes we strictly need.
 */
async function authenticate() {
  try {
    return await window.Pi!.authenticate(["username", "payments", "in_app_notifications"], recoverIncomplete);
  } catch {
    return await window.Pi!.authenticate(["username", "payments"], recoverIncomplete);
  }
}

export async function piSignIn(): Promise<string> {
  if (!window.Pi) throw new Error("not_pi_browser");
  init();
  const auth = await authenticate();
  return auth.accessToken;
}

export type PayResult = { ok: true } | { ok: false; reason: "cancelled" | "error"; ar?: string; en?: string };
/** Where the payment is: getting ready, waiting for the person in the Pi wallet, or being confirmed by our server. */
export type PayStep = "prepare" | "wallet" | "confirm";
type ProblemStage = "auth" | "create" | "sdk" | "approve" | "complete" | "cancelled" | "no_answer";

const words = (e: unknown) => (e instanceof Error ? e.message : typeof e === "string" ? e : (() => { try { return JSON.stringify(e) ?? ""; } catch { return ""; } })()).slice(0, 200);
/** Tell the server where a payment stopped and why, so the failing step can be fixed. Never blocks or changes the payment. */
export function reportPayProblem(stage: ProblemStage, item: ItemKey, purchaseId?: string, error?: unknown) {
  api("/payments/event", { body: { stage, item, ...(purchaseId ? { purchaseId } : {}), message: words(error) } }).catch(() => {});
}

/** Standard U2A flow: create payment -> server approve -> user signs -> server complete (verified). */
export async function payWithPi(item: ItemKey, onStep: (s: PayStep, purchaseId?: string) => void = () => {}): Promise<PayResult> {
  if (!canUsePiSdk()) return { ok: false, reason: "error", ar: "افتح التطبيق من Pi Browser لإتمام الدفع.", en: "Open the app in Pi Browser to pay." };
  init();
  onStep("prepare");
  // A saved app session does not mean the Pi SDK is authenticated in this page load. Without the "payments"
  // scope (or with an unfinished earlier payment) createPayment fails, so authenticate first and settle leftovers.
  try {
    pendingRecovery = Promise.resolve(undefined);
    await authenticate();
    const old = await pendingRecovery;
    if (old?.result === "completed" && old.item === item) return { ok: true }; // the earlier try had in fact gone through: never charge twice
  } catch (e) {
    reportPayProblem("auth", item, undefined, e);
    return { ok: false, reason: "error", ar: "تعذّر تفعيل صلاحية الدفع من Pi. أعد المحاولة.", en: "Could not turn on Pi payments. Please try again." };
  }
  let purchase: { purchaseId: string; amount: number; memo: string; metadata: Record<string, unknown> };
  try { purchase = await api("/purchases", { body: { item } }); }
  catch (e) { reportPayProblem("create", item, undefined, e); throw e; }
  const id = purchase.purchaseId;
  return new Promise<PayResult>((resolve) => {
    let settled = false;
    const done = (r: PayResult) => {
      if (!settled) {
        settled = true;
        resolve(r);
      }
    };
    const failed = (stage: ProblemStage) => (e: { ar?: string; en?: string }) => { reportPayProblem(stage, item, id, e); done({ ok: false, reason: "error", ar: e.ar, en: e.en }); };
    try {
      window.Pi!.createPayment(
        { amount: purchase.amount, memo: purchase.memo, metadata: purchase.metadata },
        {
          onReadyForServerApproval: (paymentId) => {
            onStep("wallet", id);
            api("/payments/approve", { body: { paymentId } }).catch(failed("approve"));
          },
          onReadyForServerCompletion: (paymentId, txid) => {
            onStep("confirm", id);
            api("/payments/complete", { body: { paymentId, txid } }).then(() => done({ ok: true })).catch(failed("complete"));
          },
          onCancel: () => {
            reportPayProblem("cancelled", item, id);
            api("/payments/cancel", { body: { purchaseId: id, reason: "cancelled" } }).catch(() => {});
            done({ ok: false, reason: "cancelled" });
          },
          onError: (error) => {
            reportPayProblem("sdk", item, id, error);
            api("/payments/cancel", { body: { purchaseId: id, reason: "error" } }).catch(() => {});
            done({ ok: false, reason: "error", ar: "تعذّر إتمام الدفع. لو خُصمت Pi من محفظتك فعلًا، سيُضاف رصيدك تلقائيًا عند فتح صفحة «الكريدت والباقات» مرة أخرى.", en: "Payment could not be completed. If Pi was actually taken from your wallet, your balance is added automatically next time you open Credits & plans." });
          },
        },
      );
    } catch (e) {
      reportPayProblem("sdk", item, id, e);
      api("/payments/cancel", { body: { purchaseId: id, reason: "error" } }).catch(() => {});
      done({ ok: false, reason: "error", ar: "تعذّر بدء الدفع من Pi. أعد المحاولة.", en: "Could not start the Pi payment. Please try again." });
    }
  });
}
