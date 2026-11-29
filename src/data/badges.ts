export type BadgeDef = { key: string; ar: string; en: string; desc_ar: string; desc_en: string; icon: string };

// Display-only reputation badges. They carry no Pi value.
export const BADGES: BadgeDef[] = [
  { key: "streak_3", ar: "شرارة", en: "Spark", desc_ar: "٣ أيام متتالية", desc_en: "3 days in a row", icon: "flame" },
  { key: "streak_7", ar: "أسبوع كامل", en: "Full week", desc_ar: "٧ أيام متتالية من التحديات", desc_en: "7 days in a row", icon: "flame" },
  { key: "streak_14", ar: "ثابت", en: "Steady", desc_ar: "١٤ يومًا متتاليًا", desc_en: "14 days in a row", icon: "flame" },
  { key: "streak_30", ar: "شهر من الالتزام", en: "30-day streak", desc_ar: "٣٠ يومًا متتاليًا", desc_en: "30 days in a row", icon: "medal" },
  { key: "streak_60", ar: "قوي", en: "Strong", desc_ar: "٦٠ يومًا متتاليًا", desc_en: "60 days in a row", icon: "medal" },
  { key: "streak_100", ar: "بطل المئة", en: "100-day hero", desc_ar: "١٠٠ يوم متتالي", desc_en: "100 days in a row", icon: "trophy" },
  { key: "sugar_hero", ar: "بطل السكر", en: "Sugar hero", desc_ar: "٧ أيام بدون سكر مضاف", desc_en: "7 sugar-free days", icon: "shield" },
  { key: "water_champ", ar: "بطل المياه", en: "Water champ", desc_ar: "١٠ أيام من تحديات المياه", desc_en: "10 water challenges done", icon: "drop" },
  { key: "walker", ar: "ماشي نشيط", en: "Active walker", desc_ar: "١٠ أيام من تحديات المشي", desc_en: "10 walking challenges done", icon: "steps" },
  { key: "regular_4w", ar: "مشارك منتظم", en: "Regular", desc_ar: "شاركت في ٤ تحديات أسبوعية", desc_en: "Joined 4 weekly challenges", icon: "medal" },
  { key: "collector", ar: "جامع المفاجآت", en: "Surprise collector", desc_ar: "فتحت ٧ مفاجآت يومية", desc_en: "Opened 7 daily surprises", icon: "sparkles" },
  { key: "group_finisher", ar: "أكمل التحدي الجماعي", en: "Group finisher", desc_ar: "٧ أيام في تحدي الأسبوع", desc_en: "7 days in a weekly group challenge", icon: "users" },
];
