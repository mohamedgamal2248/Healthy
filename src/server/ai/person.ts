// What leaves for the AI provider about a person's health, decided in ONE place.
// Declared conditions are sent only when the person switched "use my health conditions" on. Otherwise the provider gets a general
// "keep it gentle" instruction with no reason, while the app still shows its own cautions from the real conditions (never sent).
export type AiPerson = { goal: string | null; conditions: string[]; gentle: boolean };

export function aiPerson(p: { goal?: string | null; conditions?: string[] | null; ai_share_health?: boolean | null }): AiPerson {
  const conditions = p.conditions ?? [];
  const goal = p.goal ?? null;
  if (p.ai_share_health) return { goal, conditions, gentle: false };
  // Losing weight is never requested for someone who declared pregnancy, and the reason is not sent.
  return { goal: goal === "lose" && conditions.includes("pregnancy") ? null : goal, conditions: [], gentle: conditions.length > 0 };
}

/** The same words for every condition, so the provider cannot tell which one (or why). */
export const GENTLE_FOOD_AR = "تعليمات عامة: اجعل الأكل معتدلًا: بدون سكر مضاف، قليل الملح والمخللات، قليل النشويات المكررة، ومطهوًّا جيدًا بدون أي مكوّن نيئ.";
export const GENTLE_MOVE_AR = "تعليمات عامة: اجعل النشاط خفيفًا: بدون تمارين مجهدة أو قفز أو ضغط على البطن أو استلقاء مطوّل، وانصح بالتوقف عند أي تعب غير معتاد.";

/** Shown to people as the receiver of their request. */
export function aiProviderName(): string {
  const p = (process.env.AI_PROVIDER ?? "").toLowerCase();
  if (p === "anthropic") return "Anthropic";
  if (p === "openai") return "OpenAI";
  return process.env.AI_PROVIDER_LABEL || "Meta";
}
