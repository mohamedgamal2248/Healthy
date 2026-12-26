import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { makeZh, zhDate } from "../src/i18n/zh";
import { ZH_UI } from "../src/i18n/zh-ui";
import { ZH_MEALS } from "../src/i18n/zh-meals";
import { ZH_NOTIFY } from "../src/i18n/zh-notify";
import { collectTexts } from "../scripts/i18n-texts";
import { MEAL_SEEDS } from "../src/data/meals";
import { MEALS_EN } from "../src/data/meals-en";
import { notifyLang, prefersSimplifiedChinese } from "../src/lib/lang";
import * as R from "../src/lib/reminder";
import { homeRegion, regionOfTz } from "../src/lib/region";
import { buildWeekPlan, SNACKS, swapSlot, type PlanMealRef } from "../src/lib/planner";
import { PRICING } from "../src/config/pricing";
import { memoFor, paymentMismatch } from "../src/server/payment-verify";
import { detectLang, langInstruction } from "../src/server/ai/lang";
import { cleanReply, haramHit, outputIsSafe, refusalReason } from "../src/server/ai/safety";
import { violatesPrefs, prefsFromProfile } from "../src/server/ai/context";
import { limitWords } from "../src/server/ai/chat";

const read = (f: string) => readFileSync(f, "utf8");
const holes = (s: string) => new Set(s.match(/\{\d\}/g) ?? []);

test("Chinese: every text the app shows has a line, no line invents a changing part, and none mentions a dollar price", () => {
  const missing = [...collectTexts()].filter(([t]) => !(t in ZH_UI) && !(t in ZH_MEALS));
  assert.deepEqual(missing, []);
  for (const [en, zh] of [...Object.entries(ZH_UI), ...Object.entries(ZH_NOTIFY), ...Object.entries(ZH_MEALS)]) {
    assert.ok(zh.trim() || !en.trim(), `empty: ${en}`);
    for (const h of holes(zh)) assert.ok(holes(en).has(h), `${en} -> ${zh}`);
    assert.doesNotMatch(zh, /\$|美元|美金|USD/, en);
  }
  for (const m of MEAL_SEEDS) for (const t of [m.name_en, m.why_en, ...MEALS_EN[m.id].ingredients.flatMap((i) => [i.item, i.qty]), ...MEALS_EN[m.id].steps]) if (/[A-Za-z]/.test(t)) assert.ok(ZH_MEALS[t.trim()], t);
  assert.ok(Object.values(ZH_MEALS).every((t) => !haramHit(t)), "no pork or alcohol word in any meal text");
});

test("Chinese lookup: exact texts, changing parts, nested texts, dates; unknown texts stay English", () => {
  const zh = makeZh({ "Hello": "你好", "{0} days left": "还剩{0}天", "{0} credit{1} added": "已添加{0}点", "Until {0}.": "有效期至{0}。", "I ate {0}": "我吃了{0}", "Lentil soup": "扁豆汤", "a.b {0}": "点{0}" });
  assert.equal(zh("Hello"), "你好");
  assert.equal(zh("12 days left"), "还剩12天");
  assert.equal(zh("3 credits added"), "已添加3点");
  assert.equal(zh("1 credit added"), "已添加1点");
  assert.equal(zh("Until 5 January 2027."), "有效期至2027年1月5日。");
  assert.equal(zh("I ate Lentil soup"), "我吃了扁豆汤");
  assert.equal(zh("axb 1"), null, "dots in a sentence are plain text");
  assert.equal(zh("Something new"), null);
  assert.equal(zhDate("Mon, 5 Jan"), "1月5日");
});

test("notifications: every English line has a Chinese one, and the language follows the person", () => {
  const day = { target: 2000, proteinTarget: 100, eatenKcal: 900, eatenProtein: 40, entries: 2 };
  const out: { title: string; body: string }[] = [R.comebackText({ lang: "zh", seed: 0 }), R.comebackText({ lang: "zh", seed: 1 }), R.expiryText({ daysLeft: 1, lang: "zh" }), R.expiryText({ daysLeft: 3, lang: "zh" }), R.streakMilestoneText({ days: 7, record: true, lang: "zh" }), R.streakMilestoneText({ days: 7, record: false, lang: "zh" }), R.groupFinishText({ lang: "zh" }), R.cheerText({ from: "@abc", lang: "zh" }), R.duoTurnText({ partner: "@abc", lang: "zh" }), R.duoNudgeText({ partner: "@abc", lang: "zh" }), R.duoJoinedText({ partner: "@abc", lang: "zh" }), R.duoRenewText({ partner: "@abc", week: 2, lang: "zh" }), R.streakRiskText({ streak: 5, lang: "zh" }), R.welcomeNudgeText("zh"), R.weeklyText({ activeDays: 3, challenges: 1, foodDays: 2, weightDelta: -0.5, towardGoal: true, streak: 3 }, "zh")];
  for (let seed = 0; seed < 3; seed++) for (const streak of [0, 1, 2, 5]) for (const d of [null, day, { ...day, entries: 0 }, { ...day, eatenProtein: 99 }]) out.push(R.smartReminderText({ streak, lang: "zh", day: d, seed }));
  for (const d of [1, 3, 7]) for (const hasFood of [true, false]) for (const streak of [0, 3]) { const t = R.lifecycleText({ day: d, streak, hasFood, lang: "zh" }); if (t) out.push(t); }
  for (const t of out) { const z = R.inLang("zh", t); for (const s of [z.title, z.body]) assert.ok(/\p{Script=Han}/u.test(s) && !/[A-Za-z]{3,}/.test(s.replace(/Healthy|AI|@abc/g, "")), s); }
  assert.deepEqual(R.inLang("en", out[0]), out[0]);
  assert.equal(notifyLang({ language: "en", timezone: "Asia/Shanghai" }), "zh");
  assert.equal(notifyLang({ language: "en", timezone: "Asia/Shanghai", language_set_at: "2026-12-20" }), "en", "a language someone picked is never overridden");
  assert.equal(notifyLang({ language: "ar", timezone: "Asia/Shanghai" }), "ar");
  assert.equal(notifyLang({ language: "en", timezone: "Asia/Hong_Kong" }), "en");
  assert.ok(prefersSimplifiedChinese(["zh-CN"]) && prefersSimplifiedChinese(["zh"]) && !prefersSimplifiedChinese(["zh-TW"]) && !prefersSimplifiedChinese(["zh-Hant-HK"]) && !prefersSimplifiedChinese(["en-US", "zh-CN"]));
});

test("regional menu: an Asian clock beats the country of the connection; the person's own pick beats both", () => {
  assert.equal(homeRegion({ country: "US", timezone: "Asia/Shanghai" }), "east_asia");
  assert.equal(homeRegion({ country: "US", timezone: "Asia/Jakarta" }), "sea");
  assert.equal(homeRegion({ country: "US", timezone: "America/New_York" }), "usa");
  assert.equal(homeRegion({ country: "EG", timezone: "Africa/Cairo" }), "egypt");
  assert.equal(homeRegion({ country: "KR", timezone: "Africa/Cairo" }), "east_asia", "Cairo is also the default clock, so it decides nothing");
  assert.equal(homeRegion({ menu_region: "egypt", country: "CN", timezone: "Asia/Shanghai" }), "egypt");
  assert.equal(regionOfTz("Asia/Dubai"), null);
});

test("weekly Plus: a real 7-day item with its own memo; prices leave the server in Pi only", () => {
  assert.deepEqual([PRICING.plan_weekly.kind, PRICING.plan_weekly.days, PRICING.plan_weekly.credits], ["plan", 7, 15]);
  assert.ok(PRICING.plan_weekly.usd < PRICING.plan_monthly.usd && PRICING.plan_weekly.usd * 4 > PRICING.plan_monthly.usd, "cheaper to start, the month stays the better value");
  assert.notEqual(memoFor("plan_weekly"), memoFor("plan_monthly"));
  const purchase = { id: "x", username: "u", kind: "plan" as const, item_key: "plan_weekly", amount_pi: 12, pi_payment_id: null };
  const pay = (memo: string) => ({ amount: 12, memo, user_uid: "uid", direction: "user_to_app", status: {}, metadata: {} }) as never;
  assert.equal(paymentMismatch(pay(memoFor("plan_weekly")), purchase, "uid"), null);
  assert.equal(paymentMismatch(pay(memoFor("plan_monthly")), purchase, "uid"), "wrong_memo");
  for (const f of ["src/app/api/pricing/route.ts", "src/app/page.tsx", "src/app/api/wallet/route.ts"]) assert.doesNotMatch(read(f), /usd|rate\./i, f);
  assert.doesNotMatch(read("src/server/purchases.ts"), /usd:|usdPerPi/);
});

test("payment problems are recorded with a fixed set of steps, never change a purchase, and every failing step reports", () => {
  const api = read("src/app/api/payments/event/route.ts"), client = read("src/lib/pi-client.ts"), server = read("src/server/purchases.ts");
  assert.match(api, /requireUser[\s\S]*rateLimit\("pay-event"/);
  const log = server.slice(server.indexOf("export async function logPaymentProblem"));
  assert.doesNotMatch(log, /hl_purchases/);
  for (const s of ['"auth"', '"create"', '"sdk"', '"cancelled"']) assert.ok(client.includes(`reportPayProblem(${s}`), s);
  assert.match(client, /failed\("approve"\)[\s\S]*failed\("complete"\)/);
  assert.match(client, /old\?\.result === "completed" && old\.item === item\) return \{ ok: true \}/, "an earlier try that went through is not charged again");
  assert.match(read("src/components/Domain.tsx"), /export function ResumePayment/);
});

test("swap a meal: same type, tags and pool respected, day still on target, taps walk through different meals", () => {
  const meals = MEAL_SEEDS.filter((m) => m.region === "egypt") as unknown as PlanMealRef[];
  const conditions = ["diabetes"];
  const plan = buildWeekPlan({ meals, calorieTarget: 2000, conditions, goal: "lose", weekStart: "2026-12-26", seed: "swap", weightKg: 80 });
  const byId = new Map(meals.map((m) => [m.id, m]));
  for (const slot of [0, 1, 2]) {
    const tried: string[] = [];
    for (let i = 0; i < 4; i++) {
      const before = plan.days[2].slots[slot];
      tried.push(before.meal_id!);
      const id = swapSlot(plan.days, 2, slot, { meals, calorieTarget: 2000, conditions, tried });
      assert.ok(id && !tried.includes(id), "a meal not shown before");
      assert.equal(byId.get(id)!.meal_type, before.type);
      assert.ok(byId.get(id)!.tags.includes("diabetes_friendly"));
      assert.equal(new Set(plan.days[2].slots.map((s) => s.meal_id)).size, plan.days[2].slots.length);
      assert.ok(Math.abs(plan.days[2].total_kcal - 2000) <= 200, String(plan.days[2].total_kcal));
    }
  }
  const snackDay = buildWeekPlan({ meals, calorieTarget: 3200, conditions: [], goal: "gain", weekStart: "2026-12-26", seed: "s", weightKg: 90 });
  const k = snackDay.days[0].slots.findIndex((s) => s.type === "snack");
  const id = swapSlot(snackDay.days, 0, k, { meals, calorieTarget: 3200, conditions: [], exclude: (t) => /egg/i.test(t) });
  assert.ok(id && SNACKS.some((s) => s.id === id && !/egg/i.test(s.name_en)));
  assert.equal(swapSlot(plan.days, 9, 0, { meals, calorieTarget: 2000, conditions }), null);
  assert.equal(swapSlot(plan.days, 0, 0, { meals: [], calorieTarget: 2000, conditions }), null, "nothing fits: the plan stays as it is");
});

test("AI in Chinese: language detected, pork / alcohol / medical / child rules and allergies hold", () => {
  assert.equal(detectLang("高蛋白早餐"), "zh");
  assert.equal(detectLang("breakfast please", "zh"), "en");
  assert.equal(detectLang("فطار سريع", "zh"), "ar");
  assert.equal(detectLang("300", "zh"), "zh");
  assert.match(langInstruction("zh"), /SIMPLIFIED CHINESE[\s\S]*料酒/);
  for (const t of ["红烧猪肉", "加一勺料酒去腥", "培根煎蛋", "火腿三明治", "少许黄酒"]) assert.ok(haramHit(t), t);
  for (const t of ["鸡胸肉炒西兰花", "牛肉面", "清蒸鱼配米饭"]) assert.equal(haramHit(t), null, t);
  assert.equal(refusalReason("帮我治疗糖尿病"), "medical");
  assert.equal(refusalReason("给我孩子做减肥餐"), "child");
  assert.equal(refusalReason("我12岁想减肥"), "child");
  assert.equal(refusalReason("我30岁，想吃高蛋白午餐"), null);
  assert.equal(outputIsSafe("建议断食两天"), false);
  assert.equal(outputIsSafe("每天只吃800千卡"), false);
  assert.equal(outputIsSafe("每天约1800千卡"), true);
  assert.equal(cleanReply("多吃蔬菜。可以喝啤酒。多走路。"), "多吃蔬菜。 多走路。");
  const p = (allergies: string[], dislikes = "") => prefsFromProfile({ allergies, dislikes });
  assert.equal(violatesPrefs("花生酱拌面", p(["nuts"])), "nuts");
  assert.equal(violatesPrefs("番茄炒蛋", p(["eggs"])), "eggs");
  assert.equal(violatesPrefs("高蛋白鸡胸肉", p(["eggs"])), null, "蛋白质 is protein, not egg");
  assert.equal(violatesPrefs("虾仁豆腐", p(["seafood"])), "seafood");
  assert.equal(violatesPrefs("香菜牛肉", p([], "香菜、苦瓜")), "香菜");
  assert.ok(limitWords("好".repeat(400) + "。", 70).length <= 176);
});

test("screens: one challenge first, the start button explains itself, meals come in pages with photos, dark theme before paint", () => {
  const today = read("src/app/today/page.tsx");
  assert.ok(today.indexOf("FirstChallenge c=") < today.indexOf("<QuickProfile") && today.indexOf("<ChallengeCard key") < today.indexOf("<QuickStart>"));
  assert.match(read("src/components/QuickProfile.tsx"), /disabled=\{busy\} onClick=\{start\}/);
  assert.match(read("src/app/meals/page.tsx"), /meals\.slice\(0, shown\)/);
  for (const m of MEAL_SEEDS) assert.ok(existsSync(`public/food/${m.id}.webp`), m.id);
  assert.equal(readdirSync("public/food").length, MEAL_SEEDS.length);
  assert.match(read("src/app/layout.tsx"), /DISPLAY_SCRIPT/);
  assert.doesNotMatch(read("src/app/globals.css"), /@apply[^;]*bg-white/, "surfaces use the card colour so they follow the theme");
});

test("invite links: new, old and typed codes are all understood, anything else is refused", async () => {
  const { inviteUrl, readInviteCode } = await import("../src/config/invite");
  const code = "ABCDE23456";
  assert.ok(inviteUrl(code).endsWith(`/i/${code}`), "the code is in the path, which PiNet passes on");
  for (const s of [code, " abcde23456 ", inviteUrl(code), `https://healthai4171.pinet.com/?duo=${code}`, `Join me on Healthy\n${inviteUrl(code)}`]) assert.equal(readInviteCode(s), code, s);
  for (const s of ["", "abc", "ab cde 23456", "https://example.com/", "../../etc"]) assert.equal(readInviteCode(s), null, s);
});

test("an invite opened in Chrome keeps its code on the way to Pi Browser", async () => {
  const { piBrowserUrl, isAndroidChrome } = await import("../src/lib/pi-handoff");
  const before = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36" } });
  try {
    assert.ok(isAndroidChrome());
    const url = piBrowserUrl("/i/ABCDE23456");
    assert.ok(url.startsWith("intent://healthai4171.pinet.com/i/ABCDE23456#Intent"));
    assert.ok([1, 2, 3].reduce((u) => decodeURIComponent(u), url.split("browser_fallback_url=")[1]).includes("/i/ABCDE23456"), "also after installing Pi Browser");
    assert.ok(piBrowserUrl("/?ref=someone").includes("/?ref=someone"));
  } finally { if (before) Object.defineProperty(globalThis, "navigator", before); else delete (globalThis as { navigator?: unknown }).navigator; }
});
