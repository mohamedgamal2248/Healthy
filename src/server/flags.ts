import { db, must } from "./supabase";
import { HttpError } from "./http";

/** Owner switches kept in the database (kill switches, maintenance message). Cached 15 s per server instance. */
export const FLAG_KEYS = ["ai_off", "ai_off_scan", "ai_off_chat", "ai_off_fridge", "ai_off_generate", "ai_off_refine", "notifications_off", "maintenance_ar", "maintenance_en"] as const;
export type FlagKey = (typeof FLAG_KEYS)[number];
type Flags = Partial<Record<FlagKey, boolean | string>>;

let cache: { at: number; flags: Flags } | null = null;
export const invalidateFlags = () => { cache = null; };

export async function getFlags(): Promise<Flags> {
  if (cache && Date.now() - cache.at < 15_000) return cache.flags;
  try {
    const rows = must(await db().from("hl_flags").select("key,value")) as { key: FlagKey; value: boolean | string }[];
    cache = { at: Date.now(), flags: Object.fromEntries(rows.map((r) => [r.key, r.value])) as Flags };
  } catch { cache = { at: Date.now(), flags: cache?.flags ?? {} }; } // a flags problem never takes the site down
  return cache.flags;
}
export const flagOn = async (key: FlagKey) => (await getFlags())[key] === true;

/** AI kinds that can be paused one by one (plus "ai_off" for all of them). */
export type AiKind = "generate" | "scan" | "fridge" | "refine" | "chat";
export async function assertAiOn(kind: AiKind): Promise<void> {
  const f = await getFlags();
  if (f.ai_off === true || f[`ai_off_${kind}` as FlagKey] === true) {
    throw new HttpError(503, "ai_paused", "الذكاء الاصطناعي متوقف مؤقتًا للصيانة. جرّب لاحقًا، ولم يُخصم أي كريدت.", "Healthy AI is paused for maintenance. Please try again later; no credit was used.");
  }
}

/** What every visitor may know: a maintenance message and whether AI is paused. */
export async function publicStatus() {
  const f = await getFlags();
  const ar = typeof f.maintenance_ar === "string" ? f.maintenance_ar.trim() : "";
  const en = typeof f.maintenance_en === "string" ? f.maintenance_en.trim() : "";
  return { maintenance: ar || en ? { ar: ar || en, en: en || ar } : null, aiPaused: f.ai_off === true };
}
