"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { Spinner } from "./ui";

type State = { hidden?: boolean; opened: boolean; item: { rarity: "common" | "rare"; kind: "fact" | "tip" | "mini"; ar: string; en: string } | null; count: number };

/** Today's surprise: a tip, a fact or a 30-second mini challenge, revealed on tap. Different every day, sometimes a rare one. No credits. */
export function SurpriseCard() {
  const { tr, lang, toast, errMsg } = useApp();
  const { data, setData } = useGet<State>("/surprise", () => undefined);
  const [busy, setBusy] = useState(false);
  if (!data || data.hidden) return null;
  const open = async () => {
    setBusy(true);
    try { setData(await api<State>("/surprise", { body: {} })); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const kindLabel = { fact: tr("معلومة", "Fact"), tip: tr("نصيحة", "Tip"), mini: tr("تحدٍّ صغير", "Mini challenge") };
  if (!data.opened || !data.item) {
    return (
      <button type="button" onClick={open} disabled={busy} className="fade-up flex w-full items-center gap-3 rounded-2xl border-2 border-brand-200 bg-gradient-to-br from-brand-50 to-white p-3.5 text-start transition active:scale-[.98]">
        <span className="breathe flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white">{busy ? <Spinner size={22} /> : <Icon name="sparkles" size={26} />}</span>
        <span className="min-w-0 flex-1"><span className="block font-extrabold">{tr("مفاجأة اليوم", "Today's surprise")}</span><span className="block text-xs font-semibold text-ink-soft">{tr("اضغط لتفتحها: معلومة أو نصيحة أو تحدٍّ صغير", "Tap to open: a fact, a tip or a mini challenge")}</span></span>
        {data.count > 0 && <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-ink-soft">{tr(`اكتشفت ${data.count}`, `${data.count} found`)}</span>}
      </button>
    );
  }
  const rare = data.item.rarity === "rare";
  return (
    <section className={`pop rounded-2xl border-2 p-3.5 ${rare ? "border-sun-400 bg-gradient-to-br from-sun-50 to-white" : "border-brand-200 bg-brand-50/60"}`}>
      <div className="flex items-center gap-2 text-xs font-extrabold">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${rare ? "bg-sun-400 text-white" : "bg-brand-600 text-white"}`}><Icon name="sparkles" size={13} />{rare ? tr("نادرة", "Rare") : tr("مفاجأة اليوم", "Today's surprise")}</span>
        <span className="rounded-full bg-white px-2.5 py-1 text-ink-soft">{kindLabel[data.item.kind]}</span>
        <span className="ms-auto text-ink-soft">{tr(`اكتشفت ${data.count}`, `${data.count} found`)}</span>
      </div>
      <p className="mt-2 text-base font-bold leading-relaxed">{lang === "ar" ? data.item.ar : data.item.en}</p>
      <p className="muted mt-1">{tr("بكرة مفاجأة جديدة.", "A new surprise tomorrow.")}</p>
    </section>
  );
}
