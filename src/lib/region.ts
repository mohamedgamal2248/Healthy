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
const BY_TZ: [RegExp, Region][] = [
  [/^Asia\/(Shanghai|Chongqing|Harbin|Urumqi|Kashgar|Hong_Kong|Macau|Macao|Taipei|Seoul|Pyongyang|Tokyo)$/, "east_asia"],
  [/^Asia\/(Calcutta|Kolkata|Karachi|Dhaka|Colombo|Kathmandu|Katmandu)$/, "india"],
  [/^Asia\/(Jakarta|Pontianak|Makassar|Jayapura|Saigon|Ho_Chi_Minh|Kuala_Lumpur|Kuching|Singapore|Bangkok|Manila)$/, "sea"],
];
/** Asian time zones say where someone lives better than the country of the connection, which a VPN moves. Other zones say nothing (null). */
export const regionOfTz = (tz: string | null | undefined): Region | null => BY_TZ.find(([re]) => re.test(tz ?? ""))?.[1] ?? null;
/** The menu a user plans from: their own pick when set, then their clock's region, then the pack for their country. */
export const homeRegion = (p: { menu_region?: string | null; country?: string | null; timezone?: string | null }): Region => (isRegion(p.menu_region) ? p.menu_region : regionOfTz(p.timezone) ?? regionOfCountry(p.country));
export const MENU_REGIONS: Region[] = ["egypt", "east_asia", "usa", "india", "sea"];
