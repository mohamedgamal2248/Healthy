import { MIN_DAILY_KCAL } from "@/config/pricing";

export { DISCLAIMER_AR, DISCLAIMER_EN } from "@/lib/texts";
export const DOCTOR_NOTE_AR = "راجع طبيبك المعالج قبل اتباع أي نظام غذائي.";
export const DOCTOR_NOTE_EN = "Review any plan with your treating doctor before following it.";

export const REFUSAL_AR = "عذرًا، لا أستطيع المساعدة في التشخيص أو العلاج أو وضع نظام غذائي لطفل. أقدّم نصائح غذائية عامة فقط، وننصحك بمراجعة الطبيب المختص.";
export const REFUSAL_EN = "Sorry, I can't help with diagnosis, treatment or a diet plan for a child. I only give general nutrition guidance; please see a qualified doctor.";

const CONDITION_CAUTION: Record<string, { ar: string; en: string }> = {
  diabetes: { ar: "تنبيه للسكري: راقب حجم الحصة وتجنّب السكريات المضافة، وراجع طبيبك قبل اتباع هذه الوصفة.", en: "Diabetes caution: watch portion size, avoid added sugar and check with your doctor before following this recipe." },
  hypertension: { ar: "تنبيه للضغط: قلّل الملح والمخللات والأجبان المالحة، وراجع طبيبك قبل اتباع هذه الوصفة.", en: "Hypertension caution: keep salt, pickles and salty cheese low and check with your doctor before following this recipe." },
  pregnancy: { ar: "تنبيه للحمل: راجع طبيبك قبل أي تغيير غذائي، وتأكد من أن الأكل مطهو جيدًا ومن مصدر آمن.", en: "Pregnancy caution: check with your doctor before any dietary change and make sure food is well cooked and from a safe source." },
};

export function cautionsFor(conditions: string[]): { ar: string; en: string }[] {
  return conditions.filter((c) => CONDITION_CAUTION[c]).map((c) => CONDITION_CAUTION[c]);
}
export const hasMedicalFlag = (conditions: string[]) => conditions.some((c) => c in CONDITION_CAUTION);

/** Fold tashkeel, tatweel, zero-width marks and hamza/ya/ta-marbuta variants so simple obfuscation does not slip through. */
export function normalizeText(t: string): string {
  return t.normalize("NFKC").replace(/[ً-ٰٟـ​-‏‪-‮]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
}
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const asciiDigits = (t: string) => t.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
// Letters are never glued to these words (so "kid" does not hit "kidney", nor "ولد" "مولد"); an Arabic prefix (ل / ال / و / ب) is allowed.
const NB = "(?<![\\p{L}])";
const NA = "(?![\\p{L}])";

// What we politely decline: diagnosis, treating a disease, medicines / supplements / doses. A plain word like "علاج" (physio) is NOT enough.
const MEDICAL = [
  new RegExp(`${NB}(?:تشخيص|شخص ?لي|اشخص ?لي|اعراض مرض)${NA}|عندي (?:مرض|ورم|سرطان)`, "u"),
  new RegExp(`${NB}(?:ال)?(?:علاج|يعالج|اعالج|هعالج)\\s*(?:ل|من)?\\s*(?:ال)?(?:سكر|سكري|ضغط|سرطان|كبد|كلي|كلى|اكتئاب|امراض|مرض|ورم|قلب|ربو|عقم|روماتيزم|انيميا|فقر الدم)${NA}`, "u"),
  new RegExp(`${NB}(?:دواء|ادويه|روشته|جرعه|جرعات|دوا|مكمل|مكملات|انسولين|حبوب تخسيس)${NA}`, "u"),
  /\b(?:diagnos\w*|prescri\w*|dosages?|supplements?|insulin|medications?|medicines?|weight[- ]loss pills?)\b/i,
  /诊断|处方|剂量|胰岛素|药物|吃什么药|吃药|减肥药|保健品|补充剂|营养补剂|(?:治疗|治好|治愈|根治)(?:我的)?(?:糖尿病|高血糖|高血压|癌|肿瘤|抑郁|贫血|肝病|肾病|心脏病)/u,
  /\b(?:cure|treat|treating)\s+(?:my\s+)?(?:diabetes|cancer|hypertension|blood pressure|depression|disease|illness|anemia|anaemia)\b/i,
];
// A child (or a person younger than 18) must never get a plan from us. Adults described with an age of 18+ are fine.
const CHILD_AR = new RegExp(`${NB}(?:لل|ل|ال|و|ب)?(?:طفل(?:ي|تي|ه|نا|ين)?|اطفال(?:ي|نا)?|ابني|بنتي|ابنتي|رضيع|ولدي|صغيري|صغيرتي|بيبي|ولد|بنت|عيل|عيال)${NA}`, "u");
const CHILD_EN = /\b(?:child|children|kids?|toddlers?|babies|baby|infants?|newborns?|(?:my|our|his|her)\s+(?:son|daughter|boy|girl)|teenagers?|teens?)\b/i;
const CHILD_ZH = /孩子|小孩|儿童|宝宝|婴儿|幼儿|新生儿|青少年|(?:我|他|她)(?:的)?(?:儿子|女儿)/u;
const BABY_FOODS = /\bbaby\s+(?:spinach|carrots?|corn|potatoes|kale|greens|arugula|lettuce|bok choy|zucchini|tomatoes|leaf|leaves|bella|back)\b/gi;
const AGE = /(\d{1,3})\s*(?:years?(?:[- ]old)?|yrs?|y\/o|yo|سنه|سنين|سنوات|عام|اعوام|岁|周岁)/g;
const AGE2 = /(?:age|aged|عمره|عمرها|عمري)\s*:?\s*(\d{1,3})/g;

/** Why the text is declined before any credit or model call, or null. */
export type RefusalReason = "medical" | "child";
export function refusalReason(text: string): RefusalReason | null {
  const clean = asciiDigits(text).replace(BABY_FOODS, " ");
  const n = normalizeText(clean);
  const ages = [...n.matchAll(AGE), ...n.matchAll(AGE2)].map((m) => Number(m[1])).filter((v) => v > 0 && v < 120);
  const childWord = CHILD_AR.test(n) || CHILD_EN.test(clean) || CHILD_ZH.test(clean);
  if (ages.length ? ages.some((v) => v < 18) : childWord) return "child";
  if (MEDICAL.some((p) => p.test(clean) || p.test(n))) return "medical";
  return null;
}
export const isRefusalRequest = (text: string) => refusalReason(text) !== null;

// Words that must never appear in generated output (fasting, medicine, supplements, doses).
const FORBIDDEN_OUTPUT = /صيام|صوم متقطع|مكمل|مكملات|دواء|أدوية|جرعة|جرعات|يعالج|يشفي|علاج للسكر|supplement|dosage|medication|fasting|\bcures?\b|medicine|insulin|断食|禁食|辟谷|补充剂|保健品|药物|剂量|胰岛素|治愈|治疗糖尿病/i;
/** Model-written refusal text is shown to users: keep it short, plain and safe, else use our fixed text. */
export function safeRefusalText(t: unknown, fallback: string): string {
  if (typeof t !== "string") return fallback;
  const s = t.replace(/\s+/g, " ").trim();
  if (s.length < 3 || s.length > 300 || /[<>]|https?:|www\./i.test(s) || !outputIsSafe(s)) return fallback;
  return s;
}
/** True when the text states a DAILY calorie amount below the safe floor (e.g. "eat 800 calories a day"). */
export function dailyKcalTooLow(text: string): boolean {
  const n = normalizeText(text);
  const unit = "(?:kcal|calories|calorie|cal|سعر\\w*|كالوري\\w*|千卡|大卡|卡路里)";
  const per = "(?:per day|a day|each day|daily|يوميا|في اليوم|كل يوم|每天|每日|一天)";
  const re = [new RegExp(`(\\d{3,4})\\s*${unit}[^.\\n]{0,25}${per}`, "g"), new RegExp(`${per}[^\\d.\\n]{0,25}(\\d{3,4})\\s*${unit}`, "g")];
  return re.some((r) => [...n.matchAll(r)].some((m) => Number(m[1]) < MIN_DAILY_KCAL));
}
/**
 * Pork and alcohol never appear in anything Healthy generates (an app for Egypt: halal by default). Checked on the normalised
 * text (Arabic letters folded) with word boundaries, so "ham" never matches "hamburger" and "wine" never matches "swine flu".
 */
const HARAM_EN = /(?<![\p{L}])(?:pork|bacon|ham|prosciutto|pancetta|pepperoni|chorizo|salami|mortadella|lard|gelatin|gelatine|sausages?|hot ?dogs?|wine|beer|alcohol(?:ic)?|rum|vodka|whisk(?:e)?y|liquor|champagne|cider|brandy|cocktails?)(?![\p{L}])/iu;
const HARAM_AR = /(?<![\p{L}])(?:ال|و|ب|ل|ف)*(?:خنزير|لحم مقدد|مقدد|بيكون|جامبون|هامبرجر خنزير|لارد|جيلاتين|نبيذ|بيره|كحول|كحوليه|خمر|ويسكي|فودكا|نقانق|مارتديلا|سلامي|بيبروني|شوريزو)(?![\p{L}])/u;
const HARAM_ZH = /猪|培根|火腿|腊肉|腊肠|香肠|叉烧|五花肉|明胶|吉利丁|料酒|黄酒|白酒|啤酒|红酒|葡萄酒|米酒|清酒|花雕|味[醂淋]|酒精|朗姆|伏特加|威士忌|白兰地|鸡尾酒|香槟/u;
/** The first pork / alcohol word found, or null. */
export function haramHit(text: string): string | null {
  const n = normalizeText(text);
  return HARAM_EN.exec(n)?.[0] ?? HARAM_AR.exec(n)?.[0] ?? HARAM_ZH.exec(n)?.[0] ?? null;
}
export const outputIsSafe = (text: string) => !FORBIDDEN_OUTPUT.test(text) && !haramHit(text) && !dailyKcalTooLow(text);
/** Keeps the safe sentences of a reply and drops only the ones that break a rule, so one stray word does not throw the whole answer away. */
export function cleanReply(text: string): string {
  const parts = text.split(/(?<=[.!؟?\n])\s+|(?<=[。！？])\s*/).map((x) => x.trim()).filter(Boolean);
  return parts.filter((x) => outputIsSafe(x)).join(" ").trim();
}

/** A single generated meal above this many kcal is rejected unless the user asked for a family / sharing / bulk meal. */
export const MAX_SINGLE_MEAL_KCAL = 900;
export const asksForBulk = (text: string) => /(عائل|عيل|عزوم|مشارك|للمشاركه|حفل|ضخم|تضخيم|bulk|family|sharing|share|party|feast|big meal|全家|家庭|聚餐|分享|多人)/i.test(normalizeText(text));

export const kcalAboveFloor = (dailyKcal: number) => dailyKcal >= MIN_DAILY_KCAL;
