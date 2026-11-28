"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ScreenContainer } from "@/components/layout/ScreenContainer";
import { Link } from "@/i18n/navigation";
import { Chip } from "@/components/ui/Chip";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ScrollRow } from "@/components/ui/ScrollRow";
import { SearchIcon, FilterIcon, ShopIcon } from "@/components/layout/TabIcons";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductCardSkeleton } from "@/components/product/ProductCardSkeleton";
import { CatalogCard } from "@/components/product/CatalogCard";
import { CatalogCardSkeleton } from "@/components/product/CatalogCardSkeleton";
import { getJSON, patchJSON, ApiError } from "@/lib/api-client";
import { shopCache } from "@/lib/shop-cache";
import { useSavedStore } from "@/lib/store/saved-store";
import { useRoutineStore } from "@/lib/store/routine-store";
import { useShopViewStore, SHOP_PAGE_SIZE, type SortOrder } from "@/lib/store/shop-view-store";
import { useAuthStore } from "@/lib/store/auth-store";
import { SignInRequiredScreen } from "@/components/auth/SignInRequiredScreen";
import { titleCaseFromSlug } from "@/lib/text";
import { BudgetSlider } from "@/components/quiz/BudgetSlider";
import { ToggleRow } from "@/components/ui/ToggleRow";
import { RadioRow } from "@/components/ui/RadioRow";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { Product } from "@/types/product";
import type { CategoryCount } from "@/app/api/categories/route";
import type { MatchedRoutine } from "@/types/routine";
import type { UserProfile } from "@/types/user";
import type { LifestylePreferences } from "@/types/quiz";
import type { PriceRange } from "@/app/api/products/price-range/route";

const NO_PREFERENCES: LifestylePreferences = {
  healthyClearProtectedSkin: false,
  naturalFreshEffortlessAppearance: false,
  practicalComfortableAffordableProducts: false,
};

const MATCHED_PREVIEW_CAP = 5;

// Budget slider floor is fixed; the ceiling tracks the catalog's real
// priciest in-stock product (see /api/products/price-range) so the filter
// never clamps out a legitimately expensive item. Used as the fallback
// ceiling until that fetch resolves.
const BUDGET_MIN = 5000;
const FALLBACK_RANGE: PriceRange = { min: BUDGET_MIN, max: 1000000 };

export default function ShopPage() {
  const t = useTranslations("shop");
  const tc = useTranslations("common");
  const searchParams = useSearchParams();
  const savedOnly = searchParams.get("filter") === "saved";
  const savedProductIds = useSavedStore((s) => s.productIds);
  const user = useAuthStore((s) => s.user);
  const authLoaded = useAuthStore((s) => s.loaded);
  const fetchUser = useAuthStore((s) => s.fetchUser);
  const routine = useRoutineStore((s) => s.routine);
  const setRoutine = useRoutineStore((s) => s.setRoutine);
  const activeFilter = useShopViewStore((s) => s.activeFilter);
  const setActiveFilter = useShopViewStore((s) => s.setActiveFilter);
  const visibleCount = useShopViewStore((s) => s.visibleCount);
  const setVisibleCount = useShopViewStore((s) => s.setVisibleCount);
  const increaseVisibleCount = useShopViewStore((s) => s.increaseVisibleCount);
  const searchOpen = useShopViewStore((s) => s.searchOpen);
  const toggleSearchOpen = useShopViewStore((s) => s.toggleSearchOpen);
  const searchQuery = useShopViewStore((s) => s.searchQuery);
  const setSearchQuery = useShopViewStore((s) => s.setSearchQuery);
  const filterOpen = useShopViewStore((s) => s.filterOpen);
  const setFilterOpen = useShopViewStore((s) => s.setFilterOpen);
  const budget = useShopViewStore((s) => s.budget);
  const setBudget = useShopViewStore((s) => s.setBudget);
  const sortOrder = useShopViewStore((s) => s.sortOrder);
  const setSortOrder = useShopViewStore((s) => s.setSortOrder);
  const [categories, setCategories] = useState<CategoryCount[]>(shopCache.categories ?? []);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [preferences, setPreferences] = useState<LifestylePreferences>(
    shopCache.preferences?.value ?? NO_PREFERENCES
  );
  const [preferencesLoaded, setPreferencesLoaded] = useState(shopCache.preferences?.loaded ?? false);
  const [tempBudget, setTempBudget] = useState(budget);
  const [tempPreferences, setTempPreferences] = useState<LifestylePreferences>(NO_PREFERENCES);
  const [tempSortOrder, setTempSortOrder] = useState<SortOrder>(sortOrder);
  const [priceRange, setPriceRange] = useState<PriceRange>(FALLBACK_RANGE);
  const [routineChecked, setRoutineChecked] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Reset pagination whenever the underlying list changes (filter/tab
  // switch) — adjusted during render per React's "you might not need an
  // effect" guidance, rather than in a useEffect.
  const listKey = `${savedOnly}:${activeFilter}:${searchQuery}:${preferences.healthyClearProtectedSkin}:${preferences.naturalFreshEffortlessAppearance}:${preferences.practicalComfortableAffordableProducts}:${budget}:${sortOrder}`;
  const [prevListKey, setPrevListKey] = useState(listKey);
  if (listKey !== prevListKey) {
    setPrevListKey(listKey);
    setVisibleCount(SHOP_PAGE_SIZE);
  }

  // Real products matched during the quiz → analyzing flow (with real
  // matchPercent scores), not a static "matched" flag.
  const matched = useMemo(
    () => (routine ? [...routine.am, ...routine.pm].map((s) => s.product) : []),
    [routine]
  );

  const savedEmpty = savedOnly && savedProductIds.length === 0;

  useEffect(() => {
    if (shopCache.categories) return;
    getJSON<CategoryCount[]>("/api/categories").then((c) => {
      shopCache.categories = c;
      setCategories(c);
    });
  }, []);

  useEffect(() => {
    // Account-level product preferences from the Profile screen — read
    // fresh the first time Shop is visited this tab session so a toggle
    // there is reflected here; a Back navigation back to Shop reuses the
    // cached value instead of re-fetching (see lib/shop-cache.ts). A guest
    // (401) just sees the unfiltered catalog. The catalog fetch below waits
    // for this to settle so the list doesn't flash once with placeholder
    // (unfiltered) results and again once real preferences arrive a moment
    // later.
    if (shopCache.preferences) return;
    getJSON<UserProfile>("/api/profile")
      .then((p) => {
        shopCache.preferences = { value: p.preferences, loaded: true };
        setPreferences(p.preferences);
      })
      .catch((err) => {
        if (!(err instanceof ApiError && err.status === 401)) throw err;
      })
      .finally(() => {
        if (!shopCache.preferences) shopCache.preferences = { value: NO_PREFERENCES, loaded: true };
        setPreferencesLoaded(true);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    getJSON<PriceRange>("/api/products/price-range").then((fetched) => {
      if (cancelled) return;
      const clampedMax = Math.max(fetched.max, BUDGET_MIN);
      setPriceRange({ min: BUDGET_MIN, max: clampedMax });
      const current = useShopViewStore.getState().budget;
      const clamped = Math.min(Math.max(current, BUDGET_MIN), clampedMax);
      if (clamped !== current) setBudget(clamped);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (filterOpen) {
      const id = setTimeout(() => {
        setTempPreferences(preferences);
        setTempBudget(budget);
        setTempSortOrder(sortOrder);
      }, 0);
      return () => clearTimeout(id);
    }
  }, [filterOpen, preferences, budget, sortOrder]);

  async function applyFilters() {
    setFilterOpen(false);
    await patchJSON("/api/profile", { preferences: tempPreferences });
    shopCache.preferences = { value: tempPreferences, loaded: true };
    setPreferences(tempPreferences);
    setBudget(tempBudget);
    setSortOrder(tempSortOrder);
  }

  useEffect(() => {
    // Falls back to the server's cached last-computed routine (backed by
    // the real products table) if the client store is empty — e.g. a
    // fresh tab/session whose sessionStorage never saw the quiz result.
    if (routine) {
      setRoutineChecked(true);
      return;
    }
    getJSON<MatchedRoutine | null>("/api/routine")
      .then((r) => {
        if (r) setRoutine(r);
      })
      .finally(() => setRoutineChecked(true));
  }, [routine, setRoutine]);

  useEffect(() => {
    if (!preferencesLoaded) return;
    if (savedEmpty) {
      // Nothing to fetch — no saved product ids at all — so resolve the
      // loading state immediately instead of spinning the skeleton forever.
      setCatalogLoading(false);
      return;
    }
    let url: string;
    if (savedOnly) {
      url = `/api/products?ids=${savedProductIds.join(",")}`;
    } else {
      const params = new URLSearchParams({ category: activeFilter, limit: "60" });
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (preferences.healthyClearProtectedSkin) params.set("healthyClearProtectedSkin", "true");
      if (preferences.naturalFreshEffortlessAppearance)
        params.set("naturalFreshEffortlessAppearance", "true");
      if (preferences.practicalComfortableAffordableProducts)
        params.set("practicalComfortableAffordableProducts", "true");
      if (budget < priceRange.max) params.set("maxPrice", String(budget));
      params.set("sortBy", sortOrder);
      url = `/api/products?${params.toString()}`;
    }
    const cached = shopCache.catalog.get(url);
    if (cached) {
      setCatalog(cached);
      setCatalogLoading(false);
      return;
    }
    setCatalogLoading(true);
    getJSON<Product[]>(url)
      .then((data) => {
        shopCache.catalog.set(url, data);
        setCatalog(data);
      })
      .finally(() => setCatalogLoading(false));
  }, [savedOnly, savedEmpty, savedProductIds, activeFilter, searchQuery, preferences, budget, sortOrder, preferencesLoaded, priceRange]);

  // The catalog listing endpoint doesn't compute match scores — carry over
  // the real matchPercent for any product that's also in "Matched to Your
  // Scan" so the same badge shows in both places.
  const matchPercentById = useMemo(
    () => new Map(matched.map((p) => [p.id, p.matchPercent])),
    [matched]
  );
  const fullCatalog = savedEmpty ? [] : catalog;
  const displayedCatalog = fullCatalog
    .slice(0, visibleCount)
    .map((p) => (matchPercentById.has(p.id) ? { ...p, matchPercent: matchPercentById.get(p.id) } : p));
  const hasMore = visibleCount < fullCatalog.length;

  if (authLoaded && !user) {
    return (
      <SignInRequiredScreen
        title="Sign in to view your profile"
        subtitle="Your profile, saved products, and cart are tied to your account."
        onSignedIn={fetchUser}
      />
    );
  }

  return (
    <ScreenContainer>
      {!savedOnly && (
        <div className="sticky top-0 z-20 -mx-[18px] -mt-5 bg-app-bg px-[18px] pt-5 pb-3">
          <div className="flex items-center gap-2">
            <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto">
              <Chip active={activeFilter === "all"} onClick={() => setActiveFilter("all")}>
                {t("filters.all")}
              </Chip>
              {categories.map((c) => (
                <Chip
                  key={c.category}
                  active={activeFilter === c.category}
                  onClick={() => setActiveFilter(c.category)}
                >
                  {titleCaseFromSlug(c.category)}
                </Chip>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label="Filter products"
              data-showcase="shop-filter"
              className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text"
            >
              <FilterIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleSearchOpen}
              aria-label="Search products"
              data-showcase="shop-search"
              className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text"
            >
              <SearchIcon className="h-4 w-4" />
            </button>
          </div>
          {searchOpen && (
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products…"
              autoFocus
              className="mt-2 w-full rounded-full border border-border bg-surface px-[14px] py-2 text-[12.5px] text-text outline-none placeholder:text-text-faint"
            />
          )}
        </div>
      )}

      {!savedOnly && !routineChecked && (
        <>
          <SectionTitle>{t("matchedToScan")}</SectionTitle>
          <ScrollRow>
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </ScrollRow>
        </>
      )}
      {!savedOnly && routineChecked && matched.length > 0 && (
        <>
          <SectionTitle
            action={<Link href="/shop/matched">{matched.length} items</Link>}
          >
            {t("matchedToScan")}
          </SectionTitle>
          <ScrollRow>
            {matched.slice(0, MATCHED_PREVIEW_CAP).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </ScrollRow>
        </>
      )}

      <SectionTitle>{savedOnly ? "Saved Products" : t("browseCatalog")}</SectionTitle>
      <div className="grid grid-cols-2 gap-[10px]">
        {catalogLoading
          ? Array.from({ length: 6 }).map((_, i) => <CatalogCardSkeleton key={i} />)
          : displayedCatalog.map((p) => <CatalogCard key={p.id} product={p} />)}
      </div>
      {hasMore && (
        <button
          type="button"
          onClick={() => increaseVisibleCount(SHOP_PAGE_SIZE)}
          className="mt-4 w-full rounded-full border border-border bg-surface py-3 text-[12.5px] font-bold text-canvas-ink"
        >
          Load More
        </button>
      )}
      {savedOnly && !catalogLoading && displayedCatalog.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <ShopIcon className="h-9 w-9 text-text-faint" />
          <p className="text-[12.5px] text-text-muted">No saved products yet.</p>
        </div>
      )}
      {filterOpen && (
        <ConfirmDialog
          title="Filter Products"
          message="Adjust budget and preferences"
          confirmLabel={tc("apply")}
          cancelLabel={tc("cancel")}
          onCancel={() => setFilterOpen(false)}
          onConfirm={applyFilters}
        >
          <div className="space-y-4">
            <BudgetSlider
              value={tempBudget}
              onChange={setTempBudget}
              min={priceRange.min}
              max={priceRange.max}
              step={50000}
            />
            <div>
              <div className="mb-[7px] text-[12px] font-semibold text-canvas-ink-muted">
                Sort by price
              </div>
              <div className="flex gap-2.5">
                <RadioRow
                  label="Low to High"
                  checked={tempSortOrder === "price_asc"}
                  onSelect={() => setTempSortOrder("price_asc")}
                  className="mb-0 flex-1"
                />
                <RadioRow
                  label="High to Low"
                  checked={tempSortOrder === "price_desc"}
                  onSelect={() => setTempSortOrder("price_desc")}
                  className="mb-0 flex-1"
                />
              </div>
            </div>
            <ToggleRow
              label={t("filters.healthyClearProtectedSkin")}
              checked={tempPreferences.healthyClearProtectedSkin}
              onChange={() =>
                setTempPreferences({
                  ...tempPreferences,
                  healthyClearProtectedSkin: !tempPreferences.healthyClearProtectedSkin,
                })
              }
            />
            <ToggleRow
              label={t("filters.naturalFreshEffortlessAppearance")}
              checked={tempPreferences.naturalFreshEffortlessAppearance}
              onChange={() =>
                setTempPreferences({
                  ...tempPreferences,
                  naturalFreshEffortlessAppearance: !tempPreferences.naturalFreshEffortlessAppearance,
                })
              }
            />
            <ToggleRow
              label={t("filters.practicalComfortableAffordableProducts")}
              checked={tempPreferences.practicalComfortableAffordableProducts}
              onChange={() =>
                setTempPreferences({
                  ...tempPreferences,
                  practicalComfortableAffordableProducts: !tempPreferences.practicalComfortableAffordableProducts,
                })
              }
            />
          </div>
        </ConfirmDialog>
      )}
    </ScreenContainer>
  );
}
