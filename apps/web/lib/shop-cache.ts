import type { Product } from "@/types/product";
import type { CategoryCount } from "@/app/api/categories/route";
import type { LifestylePreferences } from "@/types/quiz";

/** In-memory, per-tab cache for the Shop screen's fetched data. Without
 * this, clicking a product (CatalogCard/ProductCard → /product/[id]) and
 * then going Back remounts ShopPage from scratch, which refetches
 * categories/preferences/catalog and flashes an empty grid before they
 * resolve — reads as the whole page reloading. Caching by the exact fetch
 * key means Back reuses what's already in memory instead. Lives only for
 * the tab's JS session (a real reload clears it), which is fine — this is
 * purely about smoothing client-side Back navigation, not long-term
 * freshness. */
export const shopCache: {
  categories: CategoryCount[] | null;
  preferences: { value: LifestylePreferences; loaded: boolean } | null;
  catalog: Map<string, Product[]>;
} = {
  categories: null,
  preferences: null,
  catalog: new Map(),
};
