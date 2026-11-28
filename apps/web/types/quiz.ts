export type SkinType =
  | "Oily"
  | "Dry"
  | "Combination"
  | "Sensitive"
  | "Normal"
  | "Not sure";

export type Concern =
  | "Acne & Breakouts"
  | "Fine Lines & Aging"
  | "Dark Spots / Hyperpigmentation"
  | "Dryness & Dehydration"
  | "Redness & Irritation"
  | "Large Pores";

export type Sensitivity =
  | "Fragrance"
  | "Retinoids"
  | "Essential Oils"
  | "Eczema-prone skin"
  | "Chemical Sunscreens"
  | "None of these"
  | "Not sure";

export type Climate = "Humid" | "Dry" | "Cold" | "Hot" | "Warm" | "Rainy" | "Windy";

export type Goal = "Clear Skin" | "Anti-Aging" | "Even Tone" | "Hydration";

export interface LifestylePreferences {
  healthyClearProtectedSkin: boolean;
  naturalFreshEffortlessAppearance: boolean;
  practicalComfortableAffordableProducts: boolean;
}

export interface QuizAnswers {
  skinType: SkinType | null;
  concerns: Concern[];
  sensitivities: Sensitivity[];
  climate: Climate | null;
  /** Monthly budget ceiling in Rupiah (IDR). */
  budget: number;
  lifestylePreferences: LifestylePreferences;
  goal: Goal | null;
}

export const DEFAULT_QUIZ_ANSWERS: QuizAnswers = {
  skinType: null,
  concerns: [],
  sensitivities: [],
  climate: null,
  budget: 300000,
  lifestylePreferences: {
    healthyClearProtectedSkin: false,
    naturalFreshEffortlessAppearance: false,
    practicalComfortableAffordableProducts: false,
  },
  goal: null,
};

export function normalizeLifestylePreferences(value: unknown): LifestylePreferences {
  const preferences = (value ?? {}) as Record<string, unknown>;
  return {
    healthyClearProtectedSkin: preferences.healthyClearProtectedSkin === true,
    naturalFreshEffortlessAppearance: preferences.naturalFreshEffortlessAppearance === true,
    practicalComfortableAffordableProducts: preferences.practicalComfortableAffordableProducts === true,
  };
}
