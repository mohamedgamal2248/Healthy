// Simplified Chinese on top of the bilingual texts: every screen already carries an English sentence, and this looks that sentence up.
// Keys are the English texts; a changing part (a number, a name) is written {0}, {1}... A text that has no entry stays in English.
export type Dict = Record<string, string>;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DATE = /^(?:[A-Z][a-z]{2,8},? )?(\d{1,2}) ([A-Z][a-z]{2})[a-z]*(?: (\d{4}))?$/;
const MONTH_YEAR = /^([A-Z][a-z]{2})[a-z]* (\d{4})$/;
/** "5 January 2027" (as the English texts write dates) -> "2027年1月5日". */
export function zhDate(s: string): string | null {
  const d = DATE.exec(s);
  if (d && MONTHS.includes(d[2])) return `${d[3] ? `${d[3]}年` : ""}${MONTHS.indexOf(d[2]) + 1}月${d[1]}日`;
  const m = MONTH_YEAR.exec(s);
  return m && MONTHS.includes(m[1]) ? `${m[2]}年${MONTHS.indexOf(m[1]) + 1}月` : null;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A translator over one or more dictionaries. Returns null when there is no Chinese text for the sentence. */
export function makeZh(...dicts: Dict[]): (en: string) => string | null {
  const exact = new Map<string, string>();
  const patterns: { re: RegExp; order: number[]; zh: string; weight: number }[] = [];
  for (const d of dicts) for (const [en, zh] of Object.entries(d)) {
    if (!/\{\d\}/.test(en)) { exact.set(en, zh); continue; }
    const order: number[] = [];
    const src = en.split(/(\{\d\})/).map((p) => { const m = /^\{(\d)\}$/.exec(p); if (!m) return esc(p); order.push(Number(m[1])); return "([\\s\\S]*?)"; }).join("");
    patterns.push({ re: new RegExp(`^${src}$`), order, zh, weight: en.replace(/\{\d\}/g, "").length });
  }
  patterns.sort((a, b) => b.weight - a.weight); // the most specific sentence wins
  const cache = new Map<string, string | null>();
  const find = (en: string, depth: number): string | null => {
    const hit = exact.get(en);
    if (hit !== undefined) return hit;
    if (cache.has(en)) return cache.get(en)!;
    let out: string | null = null;
    for (const p of patterns) {
      const m = p.re.exec(en);
      if (!m) continue;
      const parts: Record<number, string> = {};
      p.order.forEach((k, i) => { const v = m[i + 1]; parts[k] = (depth < 2 && /[A-Za-z]/.test(v) ? zhDate(v) ?? find(v, depth + 1) : null) ?? v; });
      out = p.zh.replace(/\{(\d)\}/g, (_, k) => parts[Number(k)] ?? "");
      break;
    }
    if (cache.size > 3000) cache.clear();
    cache.set(en, out);
    return out;
  };
  return (en) => find(en, 0);
}
