import { db, must } from "./supabase";
import { memo } from "./memo";
import { plusMembers } from "./credits";
import type { Auth } from "./auth";
import { GROUP_DEFAULTS } from "@/data/challenges";
import { addDays, dayNumber, hash, weekStart } from "@/lib/dates";
import { MEAL_SEEDS } from "@/data/meals";

/** Meals from the catalogue shown on an empty Recipes tab, clearly labelled as examples from the Healthy team (never as user activity). */
const EXAMPLE_IDS = ["foul-balady", "veggie-omelette", "lentil-soup-salad", "grilled-chicken-rice", "megadara", "molokhia-chicken"];
export const exampleMeals = () => EXAMPLE_IDS.map((id) => MEAL_SEEDS.find((m) => m.id === id)).filter(Boolean).map((m) => ({ id: m!.id, name_ar: m!.name_ar, name_en: m!.name_en, calories: m!.calories, protein_g: m!.protein_g, time_min: m!.time_min }));

export type Group = { id: string; week_start: string; challenge_id: string | null; title_ar: string; title_en: string };

/** This week's shared challenge: admin-created, otherwise a default rotated by week. */
export async function currentGroup(today: string): Promise<Group> {
  const week = weekStart(today);
  return memo(`group:${week}`, 60_000, () => loadGroup(week));
}
async function loadGroup(week: string): Promise<Group> {
  const ex = must(await db().from("hl_group_challenges").select("*").eq("week_start", week).maybeSingle()) as Group | null;
  if (ex) return ex;
  const d = GROUP_DEFAULTS[Math.floor(dayNumber(week) / 7) % GROUP_DEFAULTS.length];
  const ins = await db().from("hl_group_challenges").upsert({ week_start: week, challenge_id: d.challenge_id, title_ar: d.title_ar, title_en: d.title_en }, { onConflict: "week_start", ignoreDuplicates: true });
  if (ins.error) throw new Error(ins.error.message);
  return must(await db().from("hl_group_challenges").select("*").eq("week_start", week).single()) as Group;
}

/** Reputation-only leaderboard: verified Pioneers who have not hidden themselves. No health data. */
export async function leaderboard(groupId: string) {
  return memo(`lb:${groupId}`, 60_000, () => loadLeaderboard(groupId));
}
async function loadLeaderboard(groupId: string) {
  const members = must(await db().from("hl_group_challenge_members").select("username,days_completed").eq("group_id", groupId).order("days_completed", { ascending: false }).limit(200)) as { username: string; days_completed: number }[];
  if (!members.length) return [];
  const names = members.map((m) => m.username);
  const [profiles, streaks] = await Promise.all([
    db().from("hl_profiles").select("username,kyc_verified,leaderboard_visible").in("username", names),
    db().from("hl_streaks").select("username,current_streak,last_completed_date").in("username", names),
  ]);
  const visible = new Set((must(profiles) as { username: string; kyc_verified: boolean; leaderboard_visible: boolean }[]).filter((p) => p.kyc_verified && p.leaderboard_visible).map((p) => p.username));
  const st = new Map((must(streaks) as { username: string; current_streak: number }[]).map((s) => [s.username, s.current_streak]));
  const shown = members.filter((m) => visible.has(m.username)).slice(0, 50);
  const plus = await plusMembers(shown.map((m) => m.username)).catch(() => new Map<string, string>());
  return shown.map((m, i) => ({ rank: i + 1, username: m.username, verified: true, days: m.days_completed, streak: st.get(m.username) ?? 0, plus: plus.has(m.username), since: plus.get(m.username) }));
}

/** Authors who are KYC-verified, not deleted and did not hide themselves from community surfaces. */
async function visibleAuthors(names: string[]): Promise<Set<string>> {
  const uniq = [...new Set(names)];
  if (!uniq.length) return new Set();
  const rows = must(await db().from("hl_profiles").select("username,kyc_verified,leaderboard_visible,deleted_at").in("username", uniq)) as { username: string; kyc_verified: boolean; leaderboard_visible: boolean; deleted_at: string | null }[];
  return new Set(rows.filter((p) => p.kyc_verified && p.leaderboard_visible && !p.deleted_at).map((p) => p.username));
}

/** Top shared recipes of the last 7 days by likes + saves from verified users. */
export async function topRecipes() {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const [likes, saves] = await Promise.all([
    db().from("hl_recipe_likes").select("recipe_id,username").gte("created_at", since).limit(2000),
    db().from("hl_favourites").select("source_id,username").eq("source_type", "recipe").gte("created_at", since).limit(2000),
  ]);
  const actors = new Set<string>();
  const L = must(likes) as { recipe_id: string; username: string }[];
  const S = must(saves) as { source_id: string; username: string }[];
  L.forEach((l) => actors.add(l.username));
  S.forEach((s) => actors.add(s.username));
  const verified = actors.size ? new Set((must(await db().from("hl_profiles").select("username").in("username", [...actors]).eq("kyc_verified", true)) as { username: string }[]).map((p) => p.username)) : new Set<string>();
  const score = new Map<string, number>();
  L.filter((l) => verified.has(l.username)).forEach((l) => score.set(l.recipe_id, (score.get(l.recipe_id) ?? 0) + 1));
  S.filter((s) => verified.has(s.username)).forEach((s) => score.set(s.source_id, (score.get(s.source_id) ?? 0) + 1));
  const ids = [...score.keys()];
  if (!ids.length) return [];
  const recipes = must(await db().from("hl_recipes").select("id,username,title,content,like_count,save_count").in("id", ids).eq("shared", true).eq("hidden", false)) as { id: string; username: string; title: string; content: { recipe: { calories: number; protein: number } }; like_count: number; save_count: number }[];
  const okAuthors = await visibleAuthors(recipes.map((r) => r.username));
  return recipes
    .filter((r) => okAuthors.has(r.username))
    .map((r) => ({ id: r.id, title: r.title, author: r.username, calories: r.content?.recipe?.calories, protein: r.content?.recipe?.protein, likes: r.like_count, saves: r.save_count, score: score.get(r.id) ?? 0 }))
    .sort((x, y) => y.score - x.score)
    .slice(0, 10);
}

export const TEAMS = [
  { key: "olive", ar: "فريق الزيتون", en: "Team Olive" },
  { key: "gold", ar: "فريق الذهب", en: "Team Gold" },
] as const;
export const teamOf = (username: string) => TEAMS[hash(username) % 2].key;

/** Two teams (assigned by a stable hash): weekly total of check-in days. Reputation only. */
export async function teamBoard(groupId: string, me: string) {
  const rows = await memo(`teams:${groupId}`, 60_000, async () => must(await db().rpc("hl_team_totals", { p_group: groupId })) as { team: string; members: number; days: number }[]);
  const totals = { olive: { members: 0, days: 0 }, gold: { members: 0, days: 0 } };
  for (const r of rows) if (r.team === "olive" || r.team === "gold") totals[r.team] = { members: Number(r.members), days: Number(r.days) };
  return { teams: TEAMS.map((t) => ({ ...t, ...totals[t.key] })), myTeam: teamOf(me) };
}

/** Month ranking: check-in days in the current calendar month (verified + visible users only). */
export async function monthlyBoard(today: string) {
  const from = `${today.slice(0, 7)}-01`;
  const rows = await memo(`month:${from}:${today}`, 60_000, async () => must(await db().rpc("hl_month_board", { p_from: from, p_to: today, p_limit: 50 })) as { username: string; days: number }[]);
  const plus = await plusMembers(rows.map((r) => r.username)).catch(() => new Map<string, string>());
  return rows.map((r, i) => ({ rank: i + 1, username: r.username, verified: true, days: Number(r.days), streak: 0, plus: plus.has(r.username), since: plus.get(r.username) }));
}

/** Group-wide counters (shared by everyone, cached 30 s per instance). */
export const groupCounts = (g: Group, today: string) =>
  memo(`gc:${g.id}:${today}`, 30_000, async () => (must(await db().rpc("hl_group_counts", { p_group: g.id, p_date: today })) as { members: number; checked: number }[])[0] ?? { members: 0, checked: 0 });

/** Light counters for the engagement cards (no personal data). */
export async function groupSnapshot(username: string, today: string) {
  const g = await currentGroup(today);
  // Group-wide counters are shared by everyone and cached; only "my days" is per user.
  const [counts, me] = await Promise.all([
    memo(`gc:${g.id}:${today}`, 30_000, async () => (must(await db().rpc("hl_group_counts", { p_group: g.id, p_date: today })) as { members: number; checked: number }[])[0] ?? { members: 0, checked: 0 }),
    db().from("hl_group_challenge_members").select("days_completed").eq("group_id", g.id).eq("username", username).maybeSingle(),
  ]);
  return { title_ar: g.title_ar, title_en: g.title_en, members: Number(counts.members), checkedToday: Number(counts.checked), joined: !!me.data, myDays: (me.data as { days_completed: number } | null)?.days_completed ?? 0 };
}

/** Shared recipes, newest first (the community list; up to 30). */
export async function latestRecipes() {
  const rows = must(await db().from("hl_recipes").select("id,username,title,content,like_count,save_count,shared_at").eq("shared", true).eq("hidden", false).order("shared_at", { ascending: false }).limit(30)) as { id: string; username: string; title: string; content: { recipe: { calories: number; protein: number } }; like_count: number; save_count: number }[];
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const okAuthors = await visibleAuthors(rows.map((r) => r.username));
  return rows.filter((r) => okAuthors.has(r.username)).map((r) => ({ id: r.id, title: r.title, author: r.username, calories: r.content?.recipe?.calories, protein: r.content?.recipe?.protein, likes: r.like_count, saves: r.save_count, score: 0 }));
}

export { addDays };

export type PublicRecipe = { id: string; title: string; author: string; calories?: number; protein?: number; likes: number; saves: number };
export type PublicCommunity = {
  group: Group; board: Awaited<ReturnType<typeof leaderboard>>; monthBoard: Awaited<ReturnType<typeof monthlyBoard>>;
  teams: { key: string; ar: string; en: string; members: number; days: number }[];
  topRecipes: PublicRecipe[]; latestRecipes: PublicRecipe[]; stats: { members: number; checkedToday: number };
  examples: ReturnType<typeof exampleMeals>;
};

/** Everything on the community page that is the same for every visitor. Safe to serve from the CDN. */
export async function publicCommunity(today: string): Promise<PublicCommunity> {
  const group = await currentGroup(today);
  const [board, top, latest, month, team, counts] = await Promise.all([
    leaderboard(group.id), topRecipes(), latestRecipes(), monthlyBoard(today), teamBoard(group.id, ""),
    memo(`gc:${group.id}:${today}`, 30_000, async () => (must(await db().rpc("hl_group_counts", { p_group: group.id, p_date: today })) as { members: number; checked: number }[])[0] ?? { members: 0, checked: 0 }),
  ]);
  const strip = (r: { id: string; title: string; author: string; calories?: number; protein?: number; likes: number; saves: number }): PublicRecipe => ({ id: r.id, title: r.title, author: r.author, calories: r.calories, protein: r.protein, likes: r.likes, saves: r.saves });
  return { group, board, monthBoard: month, teams: team.teams.map((t) => ({ ...t })), topRecipes: top.map(strip), latestRecipes: latest.map(strip), stats: { members: Number(counts.members), checkedToday: Number(counts.checked) }, examples: exampleMeals() };
}


/** My past weeks: how many days I finished in the community challenge and in my own challenges, my team's result and the cheers I got. */
export async function myHistory(a: Auth) {
  const week = weekStart(a.today);
  const mem = must(await db().from("hl_group_challenge_members").select("group_id,days_completed").eq("username", a.username).limit(40)) as { group_id: string; days_completed: number }[];
  if (!mem.length) return [];
  const groups = must(await db().from("hl_group_challenges").select("id,week_start,title_ar,title_en").in("id", mem.map((m) => m.group_id)).lt("week_start", week).order("week_start", { ascending: false }).limit(6)) as { id: string; week_start: string; title_ar: string; title_en: string }[];
  if (!groups.length) return [];
  const oldest = groups[groups.length - 1].week_start;
  const [done, cheers, totals] = await Promise.all([
    db().from("hl_user_challenges").select("date").eq("username", a.username).eq("status", "completed").gte("date", oldest).lt("date", week),
    db().from("hl_cheers").select("created_at").eq("to_user", a.username).gte("created_at", `${oldest}T00:00:00Z`),
    Promise.all(groups.map((g) => memo(`teams:${g.id}`, 60_000, async () => must(await db().rpc("hl_team_totals", { p_group: g.id })) as { team: string; members: number; days: number }[]))),
  ]);
  const dates = new Set((must(done) as { date: string }[]).map((r) => r.date));
  const cheerDays = (must(cheers) as { created_at: string }[]).map((r) => r.created_at.slice(0, 10));
  const myTeam = teamOf(a.username);
  const days = new Map(mem.map((m) => [m.group_id, m.days_completed]));
  return groups.map((g, i) => {
    const end = addDays(g.week_start, 6);
    const mineDays = Array.from({ length: 7 }, (_, k) => addDays(g.week_start, k)).filter((d) => dates.has(d)).length;
    const by = Object.fromEntries(totals[i].map((t) => [t.team, Number(t.days)])) as Record<string, number>;
    const other = myTeam === "olive" ? "gold" : "olive";
    return {
      weekStart: g.week_start, weekEnd: end, title_ar: g.title_ar, title_en: g.title_en, groupDays: days.get(g.id) ?? 0, challengeDays: mineDays,
      team: myTeam, teamWon: (by[myTeam] ?? 0) === (by[other] ?? 0) ? null : (by[myTeam] ?? 0) > (by[other] ?? 0),
      cheers: cheerDays.filter((d) => d >= g.week_start && d <= end).length,
    };
  });
}

/** Has this person checked in to the weekly group challenge today? */
export async function checkedInToday(username: string, today: string): Promise<boolean> {
  const g = await currentGroup(today);
  const r = await db().from("hl_group_challenge_checks").select("date", { count: "exact", head: true }).eq("group_id", g.id).eq("username", username).eq("date", today);
  return (r.count ?? 0) > 0;
}
