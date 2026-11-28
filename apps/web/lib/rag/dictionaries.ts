import type { LifestylePreferences, Sensitivity } from "@/types/quiz";

/**
 * Entity canonicalization / dictionary tables still needed on the Next.js
 * side. The matching-only dictionaries (CONCERN_KEYWORDS, GOAL_KEYWORDS,
 * scanMetricKeywords) moved to services/matching-service/app/dictionaries.py
 * along with the matching algorithm itself.
 */

/** Ingredient terms to screen OUT of recommendations for a given sensitivity — still used by lib/rag/sensitivity-flags.ts for viewer-side ingredient flagging. */
export const SENSITIVITY_KEYWORDS: Record<Sensitivity, string[]> = {
  Fragrance: ["fragrance", "parfum"],
  Retinoids: ["retinol", "retinal", "tretinoin", "retinyl"],
  "Essential Oils": ["essential oil", "citrus oil", "lavender oil", "tea tree oil"],
  "Eczema-prone skin": ["fragrance", "alcohol denat", "sodium lauryl sulfate"],
  "Chemical Sunscreens": ["avobenzone", "oxybenzone", "octinoxate", "octocrylene", "homosalate"],
  "None of these": [],
  "Not sure": [],
};

const HEALTHY_CATEGORIES = new Set([
  "cleanser",
  "face",
  "mask",
  "moisturizer",
  "skin-care",
  "sun-care",
  "treatment",
]);
const HEALTHY_PATTERN =
  /healthy|clear|protect|sunscreen|spf|niacinamide|salicylic acid|centella|vitamin c|ceramide|hyaluronic acid|sehat|jernih|jerawat|perlindungan/i;
const NATURAL_PATTERN =
  /natural|botanical|plant|herbal|organic|alami|fresh|segar|lightweight|ringan|effortless|easy|mudah|daily/i;
const PRACTICAL_PATTERN =
  /practical|praktis|comfortable|nyaman|gentle|lembut|easy|mudah|travel|non-?sticky|lightweight|ringan/i;
const AFFORDABLE_PRICE = 200000;

/** Detects the three lifestyle preferences from the catalog's text, category and price — the real catalog has no structured preference flags. */
export function detectLifestyleTags(
  nameAndDescription: string,
  ingredients: string | null,
  category: string | null,
  price: number
): LifestylePreferences {
  return {
    healthyClearProtectedSkin:
      (category != null && HEALTHY_CATEGORIES.has(category)) ||
      HEALTHY_PATTERN.test(`${nameAndDescription} ${ingredients ?? ""}`),
    naturalFreshEffortlessAppearance: NATURAL_PATTERN.test(nameAndDescription),
    practicalComfortableAffordableProducts:
      PRACTICAL_PATTERN.test(nameAndDescription) || price <= AFFORDABLE_PRICE,
  };
}
