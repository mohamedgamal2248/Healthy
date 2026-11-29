// Which regional meal pack is "home" for a user, derived from the country the app saw at sign-in (never from the IP address itself).
import type { Region } from "@/data/meal-types";

export type { Region };
const BY_COUNTRY: Record<string, Region> = {};
const add = (r: Region, codes: string) => codes.split(" ").forEach((c) => { BY_COUNTRY[c] = r; });
add("east_asia", "KR HK TW JP CN MO");
add("usa", "US CA AU");
add("india", "IN PK BD LK NP");
add("sea", "ID VN MY SG TH PH");

/** Home region for a country code; Egypt, the Arab world, Africa and anywhere unknown keep the Egyptian menu. */
export const regionOfCountry = (code: string | null | undefined): Region => BY_COUNTRY[(code ?? "").toUpperCase()] ?? "egypt";

export const REGION_LABEL: Record<Region, [string, string]> = {
  egypt: ["مصري", "Egyptian"],
  east_asia: ["شرق آسيا", "East Asia"],
  usa: ["أمريكا", "USA"],
  india: ["الهند", "India"],
  sea: ["جنوب شرق آسيا", "South-East Asia"],
  world: ["مطابخ أخرى", "Other cuisines"],
};
export const REGION_ORDER: Region[] = ["egypt", "east_asia", "usa", "india", "sea", "world"];

export const isRegion = (v: unknown): v is Region => typeof v === "string" && (REGION_ORDER as string[]).includes(v) && v !== "world";
/** The menu a user plans from: their own pick when set, otherwise the pack for their country. */
export const homeRegion = (p: { menu_region?: string | null; country?: string | null }): Region => (isRegion(p.menu_region) ? p.menu_region : regionOfCountry(p.country));
export const MENU_REGIONS: Region[] = ["egypt", "east_asia", "usa", "india", "sea"];
