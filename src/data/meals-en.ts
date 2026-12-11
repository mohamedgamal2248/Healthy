// English ingredients + steps for every catalogue meal (the Arabic originals live next to each meal).
import { MEALS_EN_BASE } from "./meals-en-base";
import { MEALS_EN_EGYPTIAN } from "./meals-en-egyptian";
import { MEALS_EN_INTERNATIONAL } from "./meals-en-international";
import { MEALS_EN_REGIONAL } from "./meals-regional";
import { MEALS_EN_REGIONAL_MORE } from "./meals-regional-more";
import { MEALS_EN_HEALTH } from "./meals-health";

export type MealEn = { ingredients: { item: string; qty: string }[]; steps: string[] };
export const MEALS_EN: Record<string, MealEn> = { ...MEALS_EN_BASE, ...MEALS_EN_EGYPTIAN, ...MEALS_EN_INTERNATIONAL, ...MEALS_EN_REGIONAL, ...MEALS_EN_REGIONAL_MORE, ...MEALS_EN_HEALTH };
