import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { aiPerson, GENTLE_FOOD_AR, GENTLE_MOVE_AR } from "../src/server/ai/person";
import { recipeSystemPrompt } from "../src/server/ai/recipe";
import { cardSystemPrompt } from "../src/server/ai/coach";
import { chatSystemPrompt } from "../src/server/ai/chat";
import { scanSystemPrompt } from "../src/server/ai/scan";
import { fridgeSystemPrompt } from "../src/server/ai/extra";
import { dayLines } from "../src/server/ai/context";
import { assertAiConsent, type Auth } from "../src/server/auth";
import { pickDay } from "../src/server/challenges";
import { sampleWeek } from "../src/server/sample-week";
import { CHALLENGE_SEEDS } from "../src/data/challenges";
import { FOCUSES, FOCUS_TYPES } from "../src/lib/next-week";
import { PLUS_TRIAL_DAYS } from "../src/config/pricing";
import { addDays } from "../src/lib/dates";

const read = (f: string) => readFileSync(f, "utf8");
const HEALTH_WORDS = /سكري|السكر[يى]? ?ال|مرض|الضغط:|بالضغط|حامل|الحمل|diabet|hypertens|pregnan/i;
const prompts = (p: { goal: string | null; conditions: string[]; gentle: boolean }) => ({
  recipe: recipeSystemPrompt({ ...p, lang: "ar" }), workout: cardSystemPrompt("workout", { ...p, lang: "ar" }), challenge: cardSystemPrompt("challenge", { ...p, lang: "ar" }),
  chat: chatSystemPrompt({ ...p, lang: "ar" }), scan: scanSystemPrompt("en", p), fridge: fridgeSystemPrompt({ ...p, lang: "ar" }, false),
});

test("AI privacy: with sharing off no prompt differs by condition, and none names one beyond the fixed rules", () => {
  const base = prompts(aiPerson({ goal: "maintain", conditions: [], ai_share_health: false }));
  const off = ["diabetes", "hypertension", "pregnancy"].map((c) => prompts(aiPerson({ goal: "maintain", conditions: [c], ai_share_health: false })));
  assert.deepEqual(off[0], off[1]); assert.deepEqual(off[1], off[2]); // the provider cannot tell which condition it is
  for (const k of Object.keys(base) as (keyof typeof base)[]) {
    const extra = off[0][k].split("\n").filter((l) => !base[k].split("\n").includes(l)).join("\n");
    assert.ok(extra.length > 0, `${k}: a gentle instruction is added`);
    assert.doesNotMatch(extra, HEALTH_WORDS, k);
  }
  assert.doesNotMatch(GENTLE_FOOD_AR + GENTLE_MOVE_AR, HEALTH_WORDS);
  const on = prompts(aiPerson({ goal: "maintain", conditions: ["diabetes"], ai_share_health: true }));
  assert.match(on.recipe, /أعلن إصابته بالسكري/); // turned on by the person: used
  // pregnancy: weight loss is never asked for, and the goal is dropped silently
  assert.equal(aiPerson({ goal: "lose", conditions: ["pregnancy"], ai_share_health: false }).goal, null);
  assert.equal(aiPerson({ goal: "lose", conditions: ["diabetes"], ai_share_health: false }).goal, "lose");
  assert.doesNotMatch(dayLines({ kcal: 900, protein_g: 40, target: 1900, remaining: 1000, slot: "lunch", logged: true, protect: true }), /حمل|١٨|18/);
});

test("AI consent: refused without it, asked before every paid or free AI call, and never sent by the plan or the report", () => {
  const a = (at: string | null) => ({ profile: { ai_consent_at: at } }) as unknown as Auth;
  assert.throws(() => assertAiConsent(a(null)), (e: { code?: string; status?: number }) => e.code === "ai_consent_required" && e.status === 403);
  assert.doesNotThrow(() => assertAiConsent(a("2026-12-21T00:00:00Z")));
  const chef = read("src/server/chef.ts");
  assert.equal(chef.match(/assertAiConsent\(a\);/g)!.length, 5); // generate, scan, fridge, refine, chat
  assert.equal(chef.match(/if \(!aiConfigured\(\)\)/g)!.length, 5);
  assert.doesNotMatch(chef, /conditions: a\.profile\.conditions/); // real conditions never reach a prompt from here
  const plan = read("src/server/plan.ts");
  assert.match(plan, /aiConfigured\(\) && aiAllowed\) \{/);
  assert.match(plan, /weight_change_kg: a\.profile\.ai_share_health \? r\.weight_change : null/);
  assert.doesNotMatch(plan, /لمريض السكر/);
  // the only places that call the provider sit behind chef.ts and plan.ts
  const users = readdirSync("src/server").filter((f) => f.endsWith(".ts") && /from "\.\/ai\/(recipe|coach|scan|chat|extra)"/.test(read(`src/server/${f}`)) && /generate(Recipe|Card|Fridge|Chat)\(|analyzeMealPhoto\(|weeklyInsight\(/.test(read(`src/server/${f}`)));
  assert.deepEqual(users.sort(), ["chef.ts", "plan.ts"]);
  for (const f of ["src/app/chef/page.tsx", "src/components/Refine.tsx", "src/components/IngredientsAi.tsx"]) assert.match(read(f), /if \(!\(await ask\(\)\)\) return;/, f);
  const me = read("src/app/api/me/route.ts");
  assert.match(me, /if \(!ai_consent\) update\.ai_share_health = false/);
  assert.match(me, /ai_consent_at: null, ai_share_health: false/); // deleting the account clears both
  assert.match(me, /"hl_week_offers"/); assert.match(read("src/app/api/me/export/route.ts"), /get\("hl_week_offers"\)/);
});

test("next week: every day of the chosen focus has a matching challenge, three distinct types, and rotates", () => {
  const pool = CHALLENGE_SEEDS.map((c) => ({ ...c, active: true }));
  for (const focus of FOCUSES) for (const user of ["mona", "ali", "sam"]) {
    const starts_on = "2026-12-22";
    const firsts = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const day = pickDay(pool, user, addDays(starts_on, i), { focus, starts_on });
      assert.equal(day.length, 3);
      assert.equal(new Set(day.map((c) => c.type)).size, 3);
      assert.ok(FOCUS_TYPES[focus].includes(day[0].type), `${focus} day ${i}: ${day[0].type}`);
      firsts.add(day[0].id);
    }
    assert.ok(firsts.size >= 3, `${focus}: variety`);
  }
  // without a focus the picks are exactly what they were before
  assert.deepEqual(pickDay(pool, "mona", "2026-12-22", null).length, 3);
  assert.deepEqual(pickDay([], "mona", "2026-12-22", { focus: "water", starts_on: "2026-12-22" }), []);
});

test("welcome sample: a real seven-day plan that opens with foul medames, balanced and labelled as an example", () => {
  const w = sampleWeek();
  assert.equal(w.days.length, 7);
  assert.match(w.days[0].slots[0].name_en, /^Foul medames/); assert.equal(w.days[0].slots[0].type, "breakfast");
  for (const d of w.days) {
    assert.ok(Math.abs(d.total_kcal - w.target) <= w.target * 0.05, String(d.total_kcal));
    for (const t of ["breakfast", "lunch", "dinner"]) assert.ok(d.slots.some((s) => s.type === t));
    assert.ok(d.slots.filter((s) => /egg(?!plant)/i.test(s.name_en)).length <= 2);
  }
  assert.match(read("src/components/SampleWeek.tsx"), /This is only an example/);
  for (const n of [640, 1200]) assert.ok(existsSync(`public/foul-balady-${n}.webp`));
  const landing = read("src/components/Landing.tsx");
  assert.match(landing, /foul-balady-640\.webp/); assert.doesNotMatch(landing, /calories and cost|التكلفة/);
});

test("Plus: a 7-day trial everywhere it is promised, and paying ends on a receipt that leads to the plan", () => {
  assert.equal(PLUS_TRIAL_DAYS, 7);
  for (const f of ["src/components/Plus.tsx", "src/app/today/page.tsx"]) assert.doesNotMatch(read(f), /3 free days|free for 3 days|٣ أيام مجان|٣ أيام Healthy/, f);
  const d = read("src/components/Domain.tsx");
  assert.match(d, /setDone\(item\);\s+onPaid\(\);/);
  assert.match(d, /router\.push\(isPlan \? "\/plan" : "\/chef"\)/);
  assert.match(read("src/app/plan/page.tsx"), /onPaid=\{refresh\}/); // reloading here would remove the receipt before it is read
  assert.doesNotMatch(read("src/components/QuickProfile.tsx"), /155/);
});
