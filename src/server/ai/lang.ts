import { isLang, type Lang } from "@/lib/lang";
export type { Lang };

/** The script of the user's own text wins (Arabic -> ar, Chinese characters -> zh, Latin letters -> en); else the UI language. */
export function detectLang(text: string, fallback: Lang = "ar"): Lang {
  const ar = (text.match(/[؀-ۿ]/g) ?? []).length;
  const zh = (text.match(/\p{Script=Han}/gu) ?? []).length * 2; // one character carries about as much as two letters
  const en = (text.match(/[A-Za-z]/g) ?? []).length;
  if (ar === 0 && en === 0 && zh === 0) return fallback;
  if (zh > ar && zh > en) return "zh";
  return ar >= en ? "ar" : "en";
}

export const asLang = (v: unknown, fallback: Lang = "ar"): Lang => (isLang(v) ? v : fallback);
/** A fixed text in the person's language. */
export const pickText = (lang: Lang, ar: string, en: string, zh: string): string => (lang === "ar" ? ar : lang === "zh" ? zh : en);

/** Appended to every system prompt. Overrides the Arabic-only wording above it. */
export function langInstruction(lang: Lang): string {
  if (lang === "ar") return `\nاللغة المطلوبة: العربية المبسّطة لكل القيم النصية، مع إبقاء مفاتيح JSON كما هي.`;
  const zh = lang === "zh";
  return `\nLANGUAGE OVERRIDE: write EVERY text value in ${zh ? "clear, simple SIMPLIFIED CHINESE (简体中文)" : "clear, simple ENGLISH"} (names, ingredients, quantities, steps, benefits, tips, refusal message). Keep the JSON keys exactly as specified. Any Arabic words in the example JSON shape are only placeholders: replace them with real ${zh ? "Simplified Chinese" : "English"} content. ${zh ? "Use ingredients easily found in Chinese supermarkets unless the user asks otherwise, and never use cooking wine (料酒) or any alcohol, or pork in any form (including lard and ham)." : "Use ingredients easily found in Egypt unless the user asks otherwise."} If you must refuse, put the refusal message in ${zh ? "Simplified Chinese" : "English"}.`;
}
