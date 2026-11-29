import { db, must } from "./supabase";
import { E } from "./http";
import { hash } from "@/lib/dates";
import { COMMON, RARE, pickSurprise } from "@/data/surprises";
import type { Auth } from "./auth";
import { inTest } from "./experiments";

const view = (rarity: "common" | "rare", idx: number) => { const it = (rarity === "rare" ? RARE : COMMON)[idx % (rarity === "rare" ? RARE.length : COMMON.length)]; return { rarity, kind: it.kind, ar: it.ar, en: it.en }; };

/** Today's surprise: not revealed until the person opens it. `count` = how many they have opened in total. */
export async function surpriseState(a: Auth) {
  if (!(await inTest(a.username, "surprise_card"))) return { opened: false, item: null, count: 0, hidden: true }; // control group of the experiment
  const [today, count] = await Promise.all([
    db().from("hl_surprises").select("rarity,idx").eq("username", a.username).eq("day", a.today).maybeSingle(),
    db().from("hl_surprises").select("day", { count: "exact", head: true }).eq("username", a.username),
  ]);
  const row = must(today) as { rarity: "common" | "rare"; idx: number } | null;
  return { opened: !!row, item: row ? view(row.rarity, row.idx) : null, count: count.count ?? 0, hidden: false };
}

/** Open today's surprise (once per day; opening again returns the same one). Seven opened surprises earn a display badge. */
export async function openSurprise(a: Auth) {
  const p = pickSurprise(hash(`${a.username}:${a.today}:surprise`));
  const ins = await db().from("hl_surprises").upsert({ username: a.username, day: a.today, rarity: p.rarity, idx: p.idx }, { onConflict: "username,day", ignoreDuplicates: true });
  if (ins.error) throw E.bad();
  const st = await surpriseState(a);
  if (st.count >= 7) await db().from("hl_badges").upsert({ username: a.username, badge_key: "collector" }, { onConflict: "username,badge_key", ignoreDuplicates: true });
  return st;
}
