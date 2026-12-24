export type Lang = "ar" | "en" | "zh";
export const LANGS: readonly Lang[] = ["en", "ar", "zh"];
export const isLang = (v: unknown): v is Lang => v === "ar" || v === "en" || v === "zh";

/** Does this device read Simplified Chinese? (Traditional-script regions keep English unless the person picks Chinese.) */
export const prefersSimplifiedChinese = (tags: readonly string[]) => {
  const t = (tags[0] ?? "").toLowerCase();
  return t.startsWith("zh") && !/hant|-tw|-hk|-mo/.test(t);
};

const MAINLAND_TZ = new Set(["Asia/Shanghai", "Asia/Chongqing", "Asia/Harbin", "Asia/Urumqi", "Asia/Kashgar"]);
/**
 * The language to write a notification in. A language the person picked always wins. Someone who never picked one (the app starts in
 * English) and whose clock is on a mainland China time zone gets Simplified Chinese.
 */
export function notifyLang(p: { language: string | null; language_set_at?: string | null; timezone?: string | null }): Lang {
  if (p.language === "ar" || p.language === "zh") return p.language;
  return !p.language_set_at && MAINLAND_TZ.has(p.timezone ?? "") ? "zh" : "en";
}
