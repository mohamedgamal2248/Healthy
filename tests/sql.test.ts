import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

async function db() {
  const pg = new PGlite();
  for (const f of ["0001_init", "0002_cuisine_and_ai_cache", "0003_hardening_growth", "0006_referral_lock", "0007_scale", "0008_push", "0009_pi_notify", "0010_growth", "0011_macros", "0012_ai_prefs", "0013_quarantine_premium"]) {
    const sql = readFileSync(`supabase/migrations/${f}.sql`, "utf8").replace(/revoke all on [\s\S]*?;/g, "");
    await pg.exec(sql);
  }
  await pg.exec("insert into hl_profiles (username) values ('alice'),('bob')");
  return pg;
}
const bal = async (pg: PGlite, u: string) =>
  (await pg.query<{ plan: number; pack: number; trial: number }>("select * from hl_credit_balances($1)", [u])).rows[0];

test("trial grant happens once", async () => {
  const pg = await db();
  assert.equal((await pg.query<{ g: boolean }>("select hl_grant_trial('alice',3) g")).rows[0].g, true);
  assert.equal((await pg.query<{ g: boolean }>("select hl_grant_trial('alice',3) g")).rows[0].g, false);
  assert.equal((await bal(pg, "alice")).trial, 3);
});

test("spend order plan -> trial -> pack, never negative, refund restores", async () => {
  const pg = await db();
  await pg.exec("select hl_grant_trial('alice',1)");
  const p = (await pg.query<{ id: string }>("insert into hl_purchases (username,kind,item_key,amount_pi) values ('alice','pack','pack_small',1) returning id")).rows[0].id;
  await pg.query("select hl_complete_purchase($1,'tx1',2,0)", [p]);
  const r = (await pg.query<{ id: string }>("select gen_random_uuid() id")).rows[0].id;
  const kinds: (string | null)[] = [];
  for (let i = 0; i < 4; i++) {
    const id = (await pg.query<{ id: string }>("select gen_random_uuid() id")).rows[0].id;
    kinds.push((await pg.query<{ k: string | null }>("select hl_spend_credit('alice',$1) k", [id])).rows[0].k);
  }
  assert.deepEqual(kinds, ["trial", "pack", "pack", null]);
  const b = await bal(pg, "alice");
  assert.equal(b.pack + b.trial + b.plan, 0);
  void r;
});

test("refund is idempotent and restores same kind", async () => {
  const pg = await db();
  await pg.exec("select hl_grant_trial('bob',3)");
  const id = (await pg.query<{ id: string }>("select gen_random_uuid() id")).rows[0].id;
  await pg.query("select hl_spend_credit('bob',$1)", [id]);
  assert.equal((await bal(pg, "bob")).trial, 2);
  assert.equal((await pg.query<{ r: boolean }>("select hl_refund_request($1) r", [id])).rows[0].r, true);
  assert.equal((await pg.query<{ r: boolean }>("select hl_refund_request($1) r", [id])).rows[0].r, false);
  assert.equal((await bal(pg, "bob")).trial, 3);
});

test("plan purchase sets 30-day expiry, grants plan credits; expiry zeroes only plan credits", async () => {
  const pg = await db();
  const p = (await pg.query<{ id: string }>("insert into hl_purchases (username,kind,item_key,amount_pi) values ('alice','plan','monthly',3) returning id")).rows[0].id;
  await pg.query("select hl_complete_purchase($1,'tx',20,30)", [p]);
  assert.equal((await pg.query<{ r: string }>("select hl_complete_purchase($1,'tx',20,30) r", [p])).rows[0].r, "already_completed");
  const days = (await pg.query<{ d: number }>("select round(extract(epoch from (expires_at-now()))/86400)::int d from hl_subscriptions where username='alice'")).rows[0].d;
  assert.equal(days, 30);
  assert.equal((await bal(pg, "alice")).plan, 20);
  const pk = (await pg.query<{ id: string }>("insert into hl_purchases (username,kind,item_key,amount_pi) values ('alice','pack','pack_small',1) returning id")).rows[0].id;
  await pg.query("select hl_complete_purchase($1,'tx2',10,0)", [pk]);
  await pg.exec("update hl_subscriptions set expires_at = now() - interval '1 day' where username='alice'");
  const b = await bal(pg, "alice");
  assert.equal(b.plan, 0);
  assert.equal(b.pack, 10);
});

test("payment id unique across hl_purchases; ledger append-only", async () => {
  const pg = await db();
  await pg.exec("insert into hl_purchases (username,kind,item_key,amount_pi,pi_payment_id) values ('alice','pack','pack_small',1,'PAY1')");
  await assert.rejects(pg.exec("insert into hl_purchases (username,kind,item_key,amount_pi,pi_payment_id) values ('bob','pack','pack_small',1,'PAY1')"));
  await pg.exec("select hl_grant_trial('alice',3)");
  await assert.rejects(pg.exec("update hl_credit_ledger set change = 99"));
  await assert.rejects(pg.exec("delete from hl_credit_ledger"));
});

test("one official weight per week", async () => {
  const pg = await db();
  await pg.exec("insert into hl_weight_logs (username,weight_kg,logged_date,is_official,week_start) values ('alice',80,'2026-11-21',true,'2026-11-21')");
  await assert.rejects(pg.exec("insert into hl_weight_logs (username,weight_kg,logged_date,is_official,week_start) values ('alice',79,'2026-11-22',true,'2026-11-21')"));
});

test("rate limiter: allows up to max per window, then blocks", async () => {
  const pg = await db();
  const hit = async () => (await pg.query<{ r: boolean }>("select hl_rate_hit('t:alice', 60, 3) r")).rows[0].r;
  assert.deepEqual([await hit(), await hit(), await hit(), await hit()], [true, true, true, false]);
  await pg.exec("update hl_rate_limits set window_start = now() - interval '2 minutes'");
  assert.equal(await hit(), true); // window rolled over
});

test("referral reward: once per invited user, both sides credited, capped per inviter", async () => {
  const pg = await db();
  await pg.exec("insert into hl_profiles (username) values ('carol'),('dave'),('erin')");
  await pg.exec("insert into hl_referrals (invited, referrer) values ('bob','alice'),('carol','alice'),('dave','alice')");
  const reward = async (u: string, cap: number) => (await pg.query<{ r: string | null }>("select hl_reward_referral($1,1,$2) r", [u, cap])).rows[0].r;
  assert.equal(await reward("bob", 2), "alice");
  assert.equal(await reward("bob", 2), null); // never twice for the same invited user
  assert.equal(await reward("carol", 2), "alice");
  assert.equal(await reward("dave", 2), null); // inviter cap reached
  assert.equal((await bal(pg, "alice")).trial, 2);
  assert.equal((await bal(pg, "bob")).trial, 1);
  assert.equal((await bal(pg, "dave")).trial, 0);
});

test("SQL fnv hash matches the app's hash; team totals, month board and balances read-only path", async () => {
  const { hash } = await import("../src/lib/dates");
  const pg = await db();
  for (const n of ["alice", "bob", "medomohamed22", "user_9", "Zed.Q"]) {
    const r = (await pg.query<{ h: string }>("select hl_fnv($1)::text h", [n])).rows[0].h;
    assert.equal(Number(r), hash(n), n);
  }
  const g = (await pg.query<{ id: string }>("insert into hl_group_challenges (week_start,title_ar,title_en) values ('2026-01-05','x','x') returning id")).rows[0].id;
  await pg.query("insert into hl_group_challenge_members (group_id,username,days_completed) values ($1,'alice',3),($1,'bob',2)", [g]);
  const t = (await pg.query<{ team: string; members: string; days: string }>("select * from hl_team_totals($1)", [g])).rows;
  assert.equal(t.reduce((n, r) => n + Number(r.members), 0), 2);
  assert.equal(t.reduce((n, r) => n + Number(r.days), 0), 5);
  await pg.query("update hl_profiles set kyc_verified = true where username = 'alice'");
  await pg.query("insert into hl_group_challenge_checks (group_id,username,date) values ($1,'alice','2026-01-05'),($1,'alice','2026-01-06')", [g]);
  const m = (await pg.query<{ username: string; days: string }>("select * from hl_month_board('2026-01-01','2026-01-31',50)")).rows;
  assert.deepEqual(m.map((r) => [r.username, Number(r.days)]), [["alice", 2]]);
  const c = (await pg.query<{ members: string; checked: string }>("select * from hl_group_counts($1,'2026-01-05')", [g])).rows[0];
  assert.equal(Number(c.members), 2);
  assert.equal(Number(c.checked), 1);
});

test("reminders are claimed once per local day, only for people who have not done a challenge", async () => {
  const pg = await db();
  const hour = Number((await pg.query<{ h: number }>("select extract(hour from now() at time zone 'UTC')::int h")).rows[0].h);
  await pg.query("update hl_profiles set pi_uid = 'u-alice', timezone = 'UTC', reminder_hour = $1 where username = 'alice'", [hour]);
  await pg.query("update hl_profiles set pi_uid = 'u-bob', timezone = 'UTC', reminder_hour = $1 where username = 'bob'", [hour]);
  await pg.query("insert into hl_streaks (username, current_streak, longest_streak, last_completed_date, total_completed) values ('bob', 3, 3, (now() at time zone 'UTC')::date, 3)");
  const first = (await pg.query<{ username: string }>("select * from hl_claim_reminders(100)")).rows.map((r) => r.username);
  assert.deepEqual(first, ["alice"]); // bob already did today's challenge
  const second = (await pg.query("select * from hl_claim_reminders(100)")).rows;
  assert.equal(second.length, 0); // claimed: a repeated run never sends twice
  // a wrong hour is never due
  await pg.query("update hl_profiles set reminder_hour = ($1 + 5) % 24, last_reminded_on = null where username = 'alice'", [hour]);
  assert.equal((await pg.query("select * from hl_claim_reminders(100)")).rows.length, 0);
  // an unknown timezone name falls back instead of breaking the whole query
  await pg.query("update hl_profiles set timezone = 'Not/AZone' where username = 'alice'");
  await pg.query("select * from hl_claim_reminders(100)");
});

test("plan-expiry notice is sent once per expiry date and only inside the 3-day window", async () => {
  const pg = await db();
  const hour = Number((await pg.query<{ h: number }>("select extract(hour from now() at time zone 'UTC')::int h")).rows[0].h);
  await pg.query("update hl_profiles set pi_uid = 'u-' || username, timezone = 'UTC', reminder_hour = $1 where username in ('alice','bob')", [hour]);
  await pg.query("insert into hl_subscriptions (username, plan_key, started_at, expires_at) values ('alice', 'plan_monthly', now() - interval '28 days', now() + interval '2 days'), ('bob', 'plan_monthly', now(), now() + interval '10 days')");
  const a = (await pg.query<{ username: string }>("select * from hl_claim_expiry_notices(100)")).rows.map((r) => r.username);
  assert.deepEqual(a, ["alice"]);
  assert.equal((await pg.query("select * from hl_claim_expiry_notices(100)")).rows.length, 0);
});

test("duo table rejects self-invites and duplicate codes", async () => {
  const pg = await db();
  await pg.query("insert into hl_duos (code, inviter, start_date) values ('ABCDEF2345', 'alice', current_date)");
  await assert.rejects(() => pg.query("insert into hl_duos (code, inviter, invitee, start_date) values ('QWERTY2345', 'alice', 'alice', current_date)"));
  await assert.rejects(() => pg.query("insert into hl_duos (code, inviter, start_date) values ('ABCDEF2345', 'bob', current_date)"));
});

test("a purchase closed by a browser signal can be reopened and granted exactly once when Pi confirms the payment", async () => {
  const pg = await db();
  const p = (await pg.query<{ id: string }>("insert into hl_purchases (username,kind,item_key,amount_pi,status,fail_reason,pi_payment_id) values ('alice','pack','pack_small',11,'failed','error','pay-1') returning id")).rows[0].id;
  await assert.rejects(pg.query("select hl_complete_purchase($1,'tx9',10,0)", [p])); // closed rows are never granted directly
  await pg.query("update hl_purchases set status='approved', fail_reason=null where id=$1 and status in ('failed','cancelled')", [p]);
  assert.equal((await pg.query<{ r: string }>("select hl_complete_purchase($1,'tx9',10,0) r", [p])).rows[0].r, "completed");
  assert.equal((await pg.query<{ r: string }>("select hl_complete_purchase($1,'tx9',10,0) r", [p])).rows[0].r, "already_completed");
  assert.equal((await bal(pg, "alice")).pack, 10);
});

test("plan day: only today's day of this week's plan is returned", async () => {
  const pg = await db();
  await pg.exec(readFileSync("supabase/migrations/0022_plan_day.sql", "utf8").replace(/revoke all on [\s\S]*?;/g, "").replace(/grant execute on [\s\S]*?;/g, ""));
  const plan = { days: [{ date: "2026-11-28", slots: [{ type: "breakfast", source: "catalogue", meal_id: "m1", servings: 1.5, calories: 585, protein_g: 26 }], total_kcal: 585 }, { date: "2026-11-29", slots: [], total_kcal: 0 }], notes: {} };
  await pg.query("insert into hl_diet_plans (username, week_start, daily_calorie_target, daily_water_target, adjustment_kcal, plan) values ('alice','2026-11-28',2830,2000,0,$1)", [JSON.stringify(plan)]);
  const day = (d: string, w = "2026-11-28", u = "alice") => pg.query<{ r: { date: string; slots: { meal_id: string }[] } | null }>("select hl_plan_day($1,$2::date,$3) r", [u, w, d]).then((x) => x.rows[0].r);
  assert.equal((await day("2026-11-28"))?.slots[0].meal_id, "m1");
  assert.equal((await day("2026-11-29"))?.date, "2026-11-29");
  assert.equal(await day("2026-12-05"), null); // a date outside the plan
  assert.equal(await day("2026-11-28", "2026-11-21"), null); // another week
  assert.equal(await day("2026-11-28", "2026-11-28", "bob"), null); // another person
});

test("plan autolog: a day is claimed once, and the plan day reports whether it was already filled", async () => {
  const pg = await db();
  for (const f of ["0022_plan_day", "0023_plan_autolog"]) await pg.exec(readFileSync(`supabase/migrations/${f}.sql`, "utf8").replace(/revoke all on [\s\S]*?;/g, "").replace(/grant execute on [\s\S]*?;/g, ""));
  const plan = { days: [{ date: "2026-11-28", slots: [{ type: "breakfast", source: "catalogue", meal_id: "m1", servings: 1.5, calories: 585, protein_g: 26 }], total_kcal: 585 }], notes: {} };
  await pg.query("insert into hl_diet_plans (username, week_start, daily_calorie_target, daily_water_target, adjustment_kcal, plan) values ('alice','2026-11-28',2830,2000,0,$1)", [JSON.stringify(plan)]);
  const today = () => pg.query<{ r: { day: { date: string } | null; filled: boolean } }>("select hl_plan_today('alice','2026-11-28'::date,'2026-11-28') r").then((x) => x.rows[0].r);
  assert.equal((await today()).filled, false);
  assert.equal((await today()).day?.date, "2026-11-28");
  const claim = () => pg.query<{ c: boolean }>("select hl_autolog_claim('alice','2026-11-28') c").then((x) => x.rows[0].c);
  assert.equal(await claim(), true);
  assert.equal(await claim(), false); // a second call (or a second device) adds nothing
  assert.equal((await today()).filled, true);
  await pg.query("insert into hl_food_log (username, date, name, calories, protein_g, source, auto, servings) values ('alice','2026-11-28','Hummus',585,26,'meal',true,1.5)");
  const r = (await pg.query<{ auto: boolean; servings: string }>("select auto, servings from hl_food_log where username='alice'")).rows[0];
  assert.equal(r.auto, true); assert.equal(Number(r.servings), 1.5);
  await assert.rejects(pg.query("insert into hl_food_log (username, date, name, calories, protein_g, source, servings) values ('alice','2026-11-28','x',1,1,'meal',9)")); // portion limits are enforced by the database
});

test("admin insight functions run and count what they should (today, funnel, notifications, economics, experiments)", async () => {
  const pg = await db();
  for (const r of ["service_role", "anon", "authenticated"]) await pg.exec(`do $$ begin create role ${r}; exception when duplicate_object then null; end $$`);
  for (const f of ["0015_admin_activity", "0016_monitoring", "0017_user_country", "0018_broadcasts", "0019_notifications", "0022_plan_day", "0023_plan_autolog", "0026_ai_reports", "0030_admin_control"]) {
    await pg.exec(readFileSync(`supabase/migrations/${f}.sql`, "utf8").replace(/revoke all on [\s\S]*?;/g, "").replace(/grant execute on [\s\S]*?;/g, ""));
  }
  await pg.exec("update hl_profiles set created_at = now() - interval '3 days', country = 'US'");
  await pg.exec("insert into hl_user_days (username, day) values ('alice', (now() - interval '3 days')::date), ('alice', (now() - interval '1 day')::date), ('bob', (now() - interval '3 days')::date)");
  await pg.exec("insert into hl_notif_log (username, kind, opened_at) values ('alice','reminder', now()), ('bob','reminder', null), ('alice','once:risk_2026-11-29', now())");
  const today = (await pg.query<{ r: Record<string, unknown> }>("select hl_admin_today() r")).rows[0].r;
  assert.equal(Number(today.new24), 0); assert.equal(Number(today.d1_elig), 2); assert.equal(Number(today.d1_back), 1, "only alice came back after day 0");
  assert.deepEqual(today.flags, {});
  const f = (await pg.query<{ r: { overall: Record<string, number>; by_country: { key: string; registered: number }[] } }>("select hl_admin_funnel(30) r")).rows[0].r;
  assert.equal(Number(f.overall.registered), 2); assert.equal(Number(f.overall.d2), 1); assert.equal(f.by_country[0].key, "US");
  const n = (await pg.query<{ r: { by_kind: { kind: string; sent: number; opened: number }[] } }>("select hl_admin_notif_perf(14) r")).rows[0].r;
  const rem = n.by_kind.find((k) => k.kind === "reminder")!;
  assert.equal(Number(rem.sent), 2); assert.equal(Number(rem.opened), 1);
  assert.ok(n.by_kind.some((k) => k.kind === "risk"), "once:risk_<date> is grouped as 'risk'");
  const e = (await pg.query<{ r: { weeks: unknown[]; top_users: unknown[] } }>("select hl_admin_economics(4) r")).rows[0].r;
  assert.equal(e.weeks.length, 4);
  await pg.exec("insert into hl_experiment_assign (exp_key, username, variant, assigned_at) values ('surprise_card','alice','test', now() - interval '3 days'), ('surprise_card','bob','control', now() - interval '3 days')");
  const x = (await pg.query<{ r: { key: string; variants: { variant: string; d1: number; d1_elig: number }[] }[] }>("select hl_admin_experiments() r")).rows[0].r.find((y) => y.key === "surprise_card")!;
  assert.equal(x.variants.find((v) => v.variant === "test")!.d1, 1); assert.equal(x.variants.find((v) => v.variant === "control")!.d1, 0);
});

test("Plus trial: once, no credits, never over a paid plan, and a purchase during it starts today", async () => {
  const pg = await db();
  await pg.exec(readFileSync("supabase/migrations/0031_plus_trial.sql", "utf8").replace(/revoke all on [\s\S]*?;/g, ""));
  const g = async (u: string) => (await pg.query<{ g: boolean }>("select hl_grant_plus_trial($1,3) g", [u])).rows[0].g;
  assert.equal(await g("alice"), true);
  assert.equal(await g("alice"), false); // once
  const b = (await pg.query<{ plan: number; pack: number; trial: number; plan_key: string; plan_expires_at: string }>("select * from hl_credit_balances('alice')")).rows[0];
  assert.equal(b.plan_key, "plus_trial");
  assert.equal(b.plan + b.pack + b.trial, 0); // no credits come with the trial
  const days = (new Date(b.plan_expires_at).getTime() - Date.now()) / 86400_000;
  assert.ok(days > 2.9 && days < 3.1);
  // buying the plan during the trial: 30 days from today, not 3 + 30
  const p = (await pg.query<{ id: string }>("insert into hl_purchases (username,kind,item_key,amount_pi) values ('alice','plan','plan_monthly',3) returning id")).rows[0].id;
  await pg.query("select hl_complete_purchase($1,'tx',60,30)", [p]);
  const after = (await pg.query<{ plan: number; plan_key: string; plan_expires_at: string }>("select * from hl_credit_balances('alice')")).rows[0];
  assert.equal(after.plan, 60);
  assert.equal(after.plan_key, "plan_monthly");
  const d2 = (new Date(after.plan_expires_at).getTime() - Date.now()) / 86400_000;
  assert.ok(d2 > 29.9 && d2 < 30.1, `got ${d2}`);
  // someone who already paid never gets a trial
  const p2 = (await pg.query<{ id: string }>("insert into hl_purchases (username,kind,item_key,amount_pi) values ('bob','plan','plan_monthly',3) returning id")).rows[0].id;
  await pg.query("select hl_complete_purchase($1,'tx2',60,30)", [p2]);
  assert.equal(await g("bob"), false);
});

test("next-week offer: one per finished week from any streak path, backfill, consent columns, and a report that counts actions not clicks", async () => {
  const pg = await db();
  // someone whose 9-day streak was already running before the migration
  await pg.exec("insert into hl_streaks (username, current_streak, longest_streak, last_completed_date, total_completed) values ('bob', 9, 9, current_date, 9)");
  await pg.exec(readFileSync("supabase/migrations/0033_ai_consent_next_week.sql", "utf8").replace(/revoke all on [\s\S]*?;/g, "").replace(/grant (execute|select)[\s\S]*?;/g, ""));
  const offers = async (u: string) => (await pg.query<{ completed_on: string; streak: number }>("select completed_on::text, streak from hl_week_offers where username = $1 order by streak", [u])).rows;
  const back = await offers("bob");
  assert.equal(back.length, 1); assert.equal(back[0].streak, 7);
  const p = (await pg.query<{ ai_consent_at: string | null; ai_share_health: boolean }>("select ai_consent_at, ai_share_health from hl_profiles where username = 'alice'")).rows[0];
  assert.equal(p.ai_consent_at, null); assert.equal(p.ai_share_health, false); // nobody is opted in by the migration

  const day = (n: number, d: number) => pg.query("insert into hl_streaks (username, current_streak, longest_streak, last_completed_date, total_completed) values ('alice', $1, $1, current_date - $2::int, $1) on conflict (username) do update set current_streak = $1, last_completed_date = current_date - $2::int", [n, d]);
  for (let n = 1; n <= 6; n++) await day(n, 14 - n);
  assert.equal((await offers("alice")).length, 0);
  await day(7, 7); await day(7, 7); // the same day saved twice
  assert.equal((await offers("alice")).length, 1);
  for (let n = 8; n <= 14; n++) await day(n, 14 - n);
  assert.deepEqual((await offers("alice")).map((o) => o.streak), [7, 14]);
  await day(1, 0); // a broken streak creates nothing
  assert.equal((await offers("alice")).length, 2);

  await assert.rejects(pg.query("update hl_week_offers set answer = 'accepted' where username = 'alice'")); // accepting needs a focus and a start
  await pg.exec("update hl_week_offers set seen_at = now(), answer = 'accepted', focus = 'water', starts_on = completed_on + 1 where username = 'alice' and streak = 7");
  await pg.exec("update hl_week_offers set seen_at = now(), answer = 'declined' where username = 'bob'");
  const rep = async () => (await pg.query<{ r: Record<string, number> & { by_focus: { focus: string; continued: number }[] } }>("select hl_admin_next_week(90) r")).rows[0].r;
  let r = await rep();
  assert.deepEqual([r.finished, r.people, r.seen, r.accepted, r.declined, r.started, r.continued].map(Number), [3, 2, 2, 1, 1, 1, 0]);
  await pg.exec("insert into hl_challenges (id, type, title_ar, title_en) values ('w1','water','م','w')");
  await pg.exec("insert into hl_user_challenges (username, challenge_id, date, status) values ('alice','w1', current_date - 5, 'completed'), ('bob','w1', current_date, 'completed')");
  r = await rep();
  assert.equal(Number(r.continued), 1); assert.equal(Number(r.by_focus[0].continued), 1);
  assert.equal(Number(r.others_kept), 1, "bob declined but still did a challenge afterwards");
});

test("0034: reminders slow down for people who are away; payment problems and Chinese are stored", async () => {
  const pg = await db();
  await pg.exec("alter table hl_profiles add column if not exists last_seen_at timestamptz; alter table hl_profiles add column if not exists reminder_set_at timestamptz;");
  const sql = readFileSync("supabase/migrations/0034_payments_language_reminders.sql", "utf8").replace(/revoke all on [\s\S]*?;/g, "").replace(/grant (execute|select)[\s\S]*?;/g, "");
  await pg.exec(sql);
  await pg.exec(sql); // safe to run twice
  const due = async (idle: number, chose: boolean) => (await pg.query<{ d: boolean }>("select hl_reminder_due($1,$2) d", [idle, chose])).rows[0].d;
  const days = async (chose: boolean) => { const out: number[] = []; for (let i = 0; i <= 40; i++) if (await due(i, chose)) out.push(i); return out; };
  assert.deepEqual(await days(false), [0, 1, 2, 3, 7, 14, 21, 28]);
  assert.deepEqual(await days(true), [...Array.from({ length: 15 }, (_, i) => i), 21, 28]);
  // three people at their reminder hour: active, away 5 days, away 14 days
  await pg.exec("insert into hl_profiles (username) values ('carol')");
  await pg.exec("update hl_profiles set timezone = 'UTC', reminder_hour = extract(hour from now() at time zone 'UTC')::int, last_reminded_on = null");
  await pg.exec("update hl_profiles set last_seen_at = now() where username='alice'; update hl_profiles set last_seen_at = now() - interval '5 days' where username='bob'; update hl_profiles set last_seen_at = now() - interval '14 days' where username='carol'");
  const got = (await pg.query<{ username: string; idle: number }>("select username, idle from hl_claim_reminders(10) order by username")).rows;
  assert.deepEqual(got, [{ username: "alice", idle: 0 }, { username: "carol", idle: 14 }]);
  assert.equal((await pg.query("select * from hl_claim_reminders(10)")).rows.length, 0, "once per local day");
  await pg.exec("update hl_profiles set language = 'zh' where username='alice'");
  await assert.rejects(pg.exec("update hl_profiles set language = 'fr' where username='alice'"));
  await pg.exec("insert into hl_payment_events (username, stage, message) values ('alice','sdk','boom')");
  await assert.rejects(pg.exec("insert into hl_payment_events (username, stage) values ('nobody','sdk')"));
});

test("weekly Plus then 30 days: the month is added after the days already paid", async () => {
  const pg = await db();
  await pg.exec(readFileSync("supabase/migrations/0031_plus_trial.sql", "utf8").replace(/revoke all on [\s\S]*?;/g, ""));
  const buy = async (item: string, credits: number, days: number) => { const id = (await pg.query<{ id: string }>("insert into hl_purchases (username,kind,item_key,amount_pi) values ('alice','plan',$1,3) returning id", [item])).rows[0].id; await pg.query("select hl_complete_purchase($1,$2,$3,$4)", [id, `tx-${item}`, credits, days]); };
  await buy("plan_weekly", 15, 7);
  const left = async () => (await pg.query<{ d: number; k: string }>("select round(extract(epoch from (expires_at-now()))/86400)::int d, plan_key k from hl_subscriptions where username='alice'")).rows[0];
  assert.deepEqual(await left(), { d: 7, k: "plan_weekly" });
  await buy("plan_monthly", 60, 30);
  assert.deepEqual(await left(), { d: 37, k: "plan_monthly" });
  assert.equal((await bal(pg, "alice")).plan, 75);
});
