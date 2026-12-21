/** After seven days in a row the person picks one focus for the next seven: every day then has one challenge from it. */
export const FOCUSES = ["water", "move", "food"] as const;
export type Focus = (typeof FOCUSES)[number];
export const isFocus = (v: unknown): v is Focus => (FOCUSES as readonly string[]).includes(v as string);

/** Challenge types that belong to each focus. */
export const FOCUS_TYPES: Record<Focus, readonly string[]> = {
  water: ["water", "no_soda"],
  move: ["steps", "walk", "stretch"],
  food: ["vegetables", "fruit", "protein", "no_fried", "no_sugar", "mindful"],
};
export const FOCUS_LABEL: Record<Focus, { ar: string; en: string; icon: string; d_ar: string; d_en: string }> = {
  water: { ar: "مياه أكتر", en: "More water", icon: "drop", d_ar: "مياه كفاية ومن غير مشروبات غازية", d_en: "Enough water, fewer soft drinks" },
  move: { ar: "حركة أكتر", en: "More movement", icon: "bolt", d_ar: "مشي وخطوات وتمدد خفيف", d_en: "Walks, steps and light stretching" },
  food: { ar: "أكل أحسن", en: "Better meals", icon: "utensils", d_ar: "خضار وفاكهة وبروتين كل يوم", d_en: "Vegetables, fruit and protein" },
};
/** The offer stays on the Today page this many days after the week was completed. */
export const OFFER_DAYS = 7;
