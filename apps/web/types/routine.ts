import type { Product } from "@/types/product";

/** Shape returned by the matching-service (services/matching-service) — see its POST /match-routine. */
export interface MatchedRoutineStep {
  stepNumber: number;
  why: string;
  confidence: "high" | "medium" | "low";
  product: Product;
  /** KB-grounded how/when-to-use tip for this step's active (e.g. "Malam
   * saja, mulai 2-3x/minggu, selalu SPF besok paginya."). Absent when the
   * product carries no documented active. In Bahasa Indonesia. */
  usageNote?: string | null;
}

export interface MatchedRoutine {
  am: MatchedRoutineStep[];
  pm: MatchedRoutineStep[];
}
