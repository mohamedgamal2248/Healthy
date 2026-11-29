// Small Arabic text helpers for notifications (pure, unit-tested).
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const HAS_ARABIC = /[؀-ۿ]/;

/** Western digits to Arabic-Indic digits ("7" -> "٧"). */
export const arDigits = (s: string) => s.replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

/**
 * Pi's notification list lays text out left-to-right, so an Arabic line starting with a number or ending with a full stop
 * showed its numbers and punctuation on the wrong side. Arabic text gets Arabic-Indic digits and is wrapped in an RTL
 * embedding so it reads in the right order; English text is left untouched.
 */
export function rtlText(s: string): string {
  if (!HAS_ARABIC.test(s)) return s;
  const t = arDigits(s).replace(/[‪-‮⁦-⁩]/g, "");
  return `‫${t}‬`;
}

/** "N days" with correct Arabic grammar: يوم، يومان (يومين after a preposition)، ٣ أيام … ١٠ أيام، ١١ يومًا. */
export function arDays(n: number, afterPreposition = false): string {
  if (n === 1) return "يوم";
  if (n === 2) return afterPreposition ? "يومين" : "يومان";
  return n <= 10 ? `${n} أيام` : `${n} يومًا`;
}

/** Counted noun with correct Arabic grammar: [one, two, few (3-10), many (11+)], e.g. ["تحدٍّ واحد", "تحديان", "تحديات", "تحديًا"]. */
export function arCount(n: number, forms: [string, string, string, string]): string {
  if (n === 1) return forms[0];
  if (n === 2) return forms[1];
  return `${n} ${n <= 10 ? forms[2] : forms[3]}`;
}
