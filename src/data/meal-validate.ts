// Catalogue checks run before any new meal ships: halal, sane numbers, no duplicates, complete Arabic + English.
import { INGREDIENT_MAP, MEAL_TAGS } from "./ingredients";
import { regionOfOrigin, type MealSeed } from "./meal-types";

type MealEn = { ingredients: { item: string; qty: string }[]; steps: string[] };
export type MealIssue = { id: string; check: "halal" | "numbers" | "duplicate" | "translation" | "structure" | "tags"; message: string };

/** English words that make a dish non-halal (pork, alcohol, gelatin and cooking alcohols common in Asian recipes). Matched as whole words. */
export const FORBIDDEN_EN = [
  "pork", "bacon", "ham", "hams", "lard", "lardon", "lardons", "pancetta", "prosciutto", "guanciale", "speck", "chorizo", "salami", "pepperoni",
  "char siu", "lap cheong", "gelatin", "gelatine",
  "alcohol", "wine", "wines", "beer", "mirin", "sake", "soju", "makgeolli", "shaoxing", "rum", "vodka", "whisky", "whiskey", "brandy", "cognac",
  "liqueur", "champagne", "sherry", "marsala", "bourbon", "tequila", "gin", "kirsch",
  // Meal text never carries religious labels (the dishes simply contain nothing forbidden).
  "halal", "haram",
];
/** Arabic words with the same meaning. Matched against whole words after stripping common prefixes (و، ب، ال، لل...). */
export const FORBIDDEN_AR = [
  "خنزير", "لحم مقدد", "بيكون", "لارد", "سلامي", "بيبروني", "جيلاتين",
  "كحول", "نبيذ", "خمر", "بيرة", "جعة", "ميرين", "ساكي", "سوجو", "ويسكي", "فودكا", "براندي", "شمبانيا", "كونياك",
  "حلال", "حرام",
];

const PREFIXES = ["وبال", "فال", "وال", "بال", "كال", "لل", "ال", "و", "ب", "ف"];
function arabicStem(word: string): string[] {
  const out = [word];
  for (const p of PREFIXES) if (word.startsWith(p) && word.length - p.length >= 3) out.push(word.slice(p.length));
  return out;
}

/** Returns every forbidden term found in a piece of text (English or Arabic). */
export function forbiddenTerms(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const term of FORBIDDEN_EN) {
    const re = new RegExp(`(^|[^\\p{L}])${term.replace(/ /g, "\\s+")}($|[^\\p{L}])`, "u");
    if (re.test(lower)) found.add(term);
  }
  const words = lower.split(/[^\p{L}]+/u).filter(Boolean);
  const stems = new Set(words.flatMap(arabicStem));
  for (const term of FORBIDDEN_AR) {
    if (term.includes(" ")) { if (lower.includes(term)) found.add(term); }
    else if (stems.has(term)) found.add(term);
  }
  return [...found];
}

const AR = /[؀-ۿ]/;
/**
 * Health tags are claims, so each one has a rule a meal must meet (checked on the English ingredient list).
 * diabetes_friendly: no added sugar or sweet sauce, at most 600 kcal, at least 15% of energy from protein.
 * low_salt: no salty sauces, pickles or salty processed foods (olive oil is fine; olives are not).
 */
export const SWEET = /\b(?<!\bno (?:added )?)(?<!\bwithout (?:added )?)(honey|sugar|syrup|molasses|jam|ketchup|sweet soy|kecap manis|condensed milk|sweetened|dates|raisins|caramel)\b/i;
export const SALTY = /\b(soy sauce|fish sauce|oyster sauce|kimchi|pickled?|pickles|olives?(?! oil)|feta|cheddar|parmesan|halloumi|stock cube|bouillon|miso|salted|anchov\w*|sambal|ketchup|mustard|tuna|sausage|cured|smoked|kecap|(?<!unsalted )(?:chicken|vegetable|beef) stock)\b/i;
export function tagProblems(m: { tags: readonly string[]; calories: number; protein_g: number }, ingredientsEn: string): string[] {
  const out: string[] = [];
  if (m.tags.includes("diabetes_friendly")) {
    const sweet = ingredientsEn.match(SWEET);
    if (sweet) out.push(`diabetes_friendly but has "${sweet[0]}"`);
    if (m.calories > 600) out.push(`diabetes_friendly but ${m.calories} kcal (max 600)`);
    if ((m.protein_g * 4) / m.calories < 0.15) out.push(`diabetes_friendly but only ${Math.round((400 * m.protein_g) / m.calories)}% energy from protein (min 15%)`);
  }
  if (m.tags.includes("low_salt")) {
    const salty = ingredientsEn.match(SALTY);
    if (salty) out.push(`low_salt but has "${salty[0]}"`);
  }
  return out;
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const TAGS = new Set<string>(MEAL_TAGS.map((t) => t.key));

/** Checks the whole catalogue. An empty list means every meal is ready to ship. */
export function validateCatalogue(meals: MealSeed[], en: Record<string, MealEn>): MealIssue[] {
  const issues: MealIssue[] = [];
  const add = (id: string, check: MealIssue["check"], message: string) => issues.push({ id, check, message });
  const ids = new Map<string, number>(), namesEn = new Map<string, string>(), namesAr = new Map<string, string>();

  for (const m of meals) {
    const t = en[m.id];

    // Halal: Arabic and English text of the dish, ingredients and steps.
    const bad = forbiddenTerms(JSON.stringify(m) + " " + JSON.stringify(t ?? {}));
    if (bad.length) add(m.id, "halal", `forbidden: ${bad.join(", ")}`);

    // Numbers: one realistic serving.
    if (m.calories < 150 || m.calories > 900) add(m.id, "numbers", `calories ${m.calories} outside 150-900`);
    if (m.protein_g < 3) add(m.id, "numbers", `protein ${m.protein_g} g is too low`);
    if (m.protein_g * 4 > m.calories * 0.6) add(m.id, "numbers", `protein ${m.protein_g} g is over 60% of ${m.calories} kcal`);
    if (m.time_min < 3 || m.time_min > 120) add(m.id, "numbers", `time ${m.time_min} min outside 3-120`);

    // Duplicates: id and names.
    ids.set(m.id, (ids.get(m.id) ?? 0) + 1);
    for (const [map, name] of [[namesEn, norm(m.name_en)], [namesAr, norm(m.name_ar)]] as const) {
      const prev = map.get(name);
      if (prev && prev !== m.id) add(m.id, "duplicate", `same name as ${prev}: "${name}"`);
      else map.set(name, m.id);
    }

    // Structure.
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(m.id)) add(m.id, "structure", "id must be lowercase-kebab-case");
    if (m.ingredients.length < 3 || m.steps.length < 3) add(m.id, "structure", "needs at least 3 ingredients and 3 steps");
    for (const i of m.ingredients) if (i.key && !INGREDIENT_MAP[i.key]) add(m.id, "structure", `unknown ingredient key "${i.key}"`);
    for (const tag of m.tags) if (!TAGS.has(tag)) add(m.id, "structure", `unknown tag "${tag}"`);
    if (m.tags.includes("vegetarian") && m.ingredients.some((i) => ["chicken", "beef", "ground_beef", "lamb", "turkey", "fish", "tuna", "shrimp"].includes(i.key ?? "")))
      add(m.id, "structure", "tagged vegetarian but has meat or fish");
    if (m.cuisine === "international") {
      if (!m.origin_ar || !m.origin_en) add(m.id, "structure", "international dish without origin");
      else if (m.region !== regionOfOrigin(m.origin_en)) add(m.id, "structure", `region ${m.region} does not match origin ${m.origin_en}`);
    }

    // Health tags must be earned (rules above).
    if (t) for (const msg of tagProblems(m, t.ingredients.map((i) => i.item).join("; "))) add(m.id, "tags", msg);

    // Translation: complete Arabic and English, same shape.
    if (!AR.test(m.name_ar) || !AR.test(m.why_ar)) add(m.id, "translation", "Arabic name or description missing");
    if (AR.test(m.name_en) || AR.test(m.why_en)) add(m.id, "translation", "Arabic text in English name or description");
    if (!m.steps.every((s) => AR.test(s)) || !m.ingredients.every((i) => AR.test(i.item))) add(m.id, "translation", "Arabic ingredients or steps incomplete");
    if (!t) add(m.id, "translation", "no English ingredients and steps");
    else {
      if (t.ingredients.length !== m.ingredients.length || t.steps.length !== m.steps.length) add(m.id, "translation", "English and Arabic lists differ in length");
      if (AR.test(JSON.stringify(t))) add(m.id, "translation", "Arabic text left in English version");
    }
  }
  for (const [id, n] of ids) if (n > 1) add(id, "duplicate", `id used ${n} times`);

  // Near-duplicates: same region and most of the dish words shared (e.g. "Thai basil chicken with rice" vs "Pad kra pao: Thai basil chicken with rice").
  const seen = new Set<string>();
  for (let a = 0; a < meals.length; a++) {
    for (let b = a + 1; b < meals.length; b++) {
      const x = meals[a], y = meals[b];
      // Only named international dishes: Egyptian names are plain ingredient lists, so shared words do not mean the same dish.
      if (x.cuisine !== "international" || y.cuisine !== "international" || x.region !== y.region || x.id === y.id) continue;
      const score = similarity(dishWords(x), dishWords(y));
      const key = `${x.id}|${y.id}`;
      if (score >= SIMILAR && !seen.has(key)) { seen.add(key); add(y.id, "duplicate", `too similar to ${x.id} (${Math.round(score * 100)}%)`); }
    }
  }
  return issues;
}

/** Share of dish words two meals have in common (0-1), measured against the shorter name. */
export const SIMILAR = 0.75;
const STOP = new Set(["with", "and", "the", "a", "of", "in", "on", "style", "light", "rice", "bowl", "plate", "korean", "japanese", "chinese", "thai", "vietnamese", "indonesian", "malaysian", "american", "hong", "kong", "salad", "soup", "grilled", "baked", "steamed", "boiled", "fried", "sandwich", "wrap", "toast"]);
function dishWords(m: MealSeed): Set<string> {
  return new Set(norm(m.name_en).split(" ").map((w) => w.replace(/s$/, "")).filter((w) => w.length > 1 && !STOP.has(w)));
}
function similarity(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const w of a) if (b.has(w)) common++;
  return common < 2 ? 0 : common / Math.min(a.size, b.size);
}

/** Meals per region and meal type, for the report. */
type SnackSeed = { id: string; name_ar: string; name_en: string; calories: number; protein_g: number; tags: string[] };

/** Same rules for the planner's snacks: halal, sane numbers, Arabic + English name, and health tags earned from the English name. */
export function validateSnacks(snacks: SnackSeed[]): MealIssue[] {
  const issues: MealIssue[] = [];
  const add = (id: string, check: MealIssue["check"], message: string) => issues.push({ id, check, message });
  const ids = new Set<string>();
  for (const x of snacks) {
    if (!x.id.startsWith("snack-")) add(x.id, "structure", "snack id must start with snack-");
    if (ids.has(x.id)) add(x.id, "duplicate", "id used twice");
    ids.add(x.id);
    for (const t of forbiddenTerms(`${x.name_ar} ${x.name_en}`)) add(x.id, "halal", `contains "${t}"`);
    if (x.calories < 100 || x.calories > 500) add(x.id, "numbers", `${x.calories} kcal (snacks stay 100-500)`);
    if (x.protein_g * 4 > x.calories) add(x.id, "numbers", "protein energy above total calories");
    for (const t of x.tags) if (!TAGS.has(t)) add(x.id, "structure", `unknown tag ${t}`);
    for (const msg of tagProblems(x, x.name_en)) add(x.id, "tags", msg);
    if (!AR.test(x.name_ar) || AR.test(x.name_en)) add(x.id, "translation", "needs an Arabic and an English name");
  }
  return issues;
}

export function coverage(meals: MealSeed[]): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const m of meals) {
    out[m.region] ??= { breakfast: 0, lunch: 0, dinner: 0, total: 0 };
    out[m.region][m.meal_type]++;
    out[m.region].total++;
  }
  return out;
}
