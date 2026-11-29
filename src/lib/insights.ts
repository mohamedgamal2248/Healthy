import { addDays } from "./dates";

export type FoodRow = { date: string; calories: number; protein_g: number | string; carbs_g: number | string | null; fat_g: number | string | null };
export type HabitRow = { date: string; water_cups: number | null; steps: number | null };
export type WeekPoint = { start: string; days: number; kcal: number | null; protein: number | null; water: number | null };
export type Insights = {
  days: number; from: string; to: string; target: number | null;
  weeks: WeekPoint[]; daysLogged: number; avgKcal: number | null; avgProtein: number | null;
  /** Share of calories from protein / carbs / fat over fully logged days (null when nothing is logged). */
  macros: { p: number; c: number; f: number } | null;
  bestWeek: string | null;
};

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((n, v) => n + v, 0) / xs.length) : null);

/**
 * Plus insights over the last N days, from the person's own logs. Only fully logged days count (a day under half the target
 * is a partial log, not "ate 300 kcal"), the same rule as the progress page. Weeks start on the first day of the window.
 */
export function buildInsights(food: FoodRow[], habits: HabitRow[], today: string, days: number, target: number | null): Insights {
  const from = addDays(today, -(days - 1));
  const perDay = new Map<string, { kcal: number; p: number; c: number; f: number }>();
  for (const r of food) {
    if (r.date < from || r.date > today) continue;
    const d = perDay.get(r.date) ?? { kcal: 0, p: 0, c: 0, f: 0 };
    d.kcal += r.calories; d.p += Number(r.protein_g) || 0; d.c += Number(r.carbs_g) || 0; d.f += Number(r.fat_g) || 0;
    perDay.set(r.date, d);
  }
  const minFull = target ? target * 0.5 : 800;
  const full = [...perDay].filter(([, v]) => v.kcal >= minFull);
  const water = new Map(habits.filter((h) => h.water_cups != null).map((h) => [h.date, h.water_cups as number]));
  const weeks: WeekPoint[] = [];
  for (let s = from; s <= today; s = addDays(s, 7)) {
    const end = addDays(s, 6);
    const inWeek = full.filter(([d]) => d >= s && d <= end);
    const wWater = [...water].filter(([d]) => d >= s && d <= end).map(([, v]) => v);
    weeks.push({ start: s, days: inWeek.length, kcal: avg(inWeek.map(([, v]) => v.kcal)), protein: avg(inWeek.map(([, v]) => v.p)), water: wWater.length ? Math.round((wWater.reduce((n, v) => n + v, 0) / wWater.length) * 10) / 10 : null });
  }
  const tot = full.reduce((a, [, v]) => ({ p: a.p + v.p * 4, c: a.c + v.c * 4, f: a.f + v.f * 9 }), { p: 0, c: 0, f: 0 });
  const sum = tot.p + tot.c + tot.f;
  const macros = sum > 0 ? { p: Math.round((tot.p / sum) * 100), c: Math.round((tot.c / sum) * 100), f: 0 } : null;
  if (macros) macros.f = Math.max(0, 100 - macros.p - macros.c);
  const best = weeks.filter((w) => w.days > 0).sort((a, b) => b.days - a.days || (a.start < b.start ? 1 : -1))[0];
  return {
    days, from, to: today, target, weeks, daysLogged: full.length,
    avgKcal: avg(full.map(([, v]) => v.kcal)), avgProtein: avg(full.map(([, v]) => v.p)), macros, bestWeek: best?.start ?? null,
  };
}

/** One CSV cell: quotes doubled, and a leading = + - @ neutralised so a spreadsheet never runs a food name as a formula. */
export const csvCell = (v: string | number | null | undefined) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (head: string[], rows: (string | number | null | undefined)[][]) => [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
