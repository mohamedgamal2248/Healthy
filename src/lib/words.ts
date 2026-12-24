const HAN = /\p{Script=Han}/gu;
/** Words in a text. Chinese has no spaces between words, so two characters count as one. */
export const wordCount = (s: string): number => Math.ceil((s.match(HAN) ?? []).length / 2) + (s.replace(HAN, " ").match(/[^\s\p{P}]\S*/gu) ?? []).length;
