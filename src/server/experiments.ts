import { db, must } from "./supabase";
import { hash } from "@/lib/dates";

type Exp = { key: string; enabled: boolean; test_pct: number };
let cache: { at: number; exps: Map<string, Exp> } | null = null;
const assigned = new Map<string, boolean>(); // "key:username" -> in the test group
export const invalidateExperiments = () => { cache = null; assigned.clear(); };

async function experiments(): Promise<Map<string, Exp>> {
  if (cache && Date.now() - cache.at < 30_000) return cache.exps;
  try {
    const rows = must(await db().from("hl_experiments").select("key,enabled,test_pct")) as Exp[];
    cache = { at: Date.now(), exps: new Map(rows.map((r) => [r.key, r])) };
  } catch { cache = { at: Date.now(), exps: cache?.exps ?? new Map() }; }
  return cache.exps;
}

/**
 * Is this person in the TEST group of an experiment (the group that gets the feature)?
 * When the experiment is off (or unknown) everybody gets the feature, i.e. today's behaviour. When it is on, each person is
 * assigned once (stable hash against the test percentage) and the assignment is stored so results can be compared later.
 */
export async function inTest(username: string, key: string): Promise<boolean> {
  const exp = (await experiments()).get(key);
  if (!exp || !exp.enabled) return true;
  const ck = `${key}:${username}`;
  const hit = assigned.get(ck);
  if (hit !== undefined) return hit;
  try {
    const cur = must(await db().from("hl_experiment_assign").select("variant").eq("exp_key", key).eq("username", username).maybeSingle()) as { variant: "control" | "test" } | null;
    let variant = cur?.variant;
    if (!variant) {
      variant = hash(`${key}:${username}`) % 100 < exp.test_pct ? "test" : "control";
      await db().from("hl_experiment_assign").upsert({ exp_key: key, username, variant }, { onConflict: "exp_key,username", ignoreDuplicates: true });
    }
    if (assigned.size > 20000) assigned.clear();
    assigned.set(ck, variant === "test");
    return variant === "test";
  } catch { return true; }
}
