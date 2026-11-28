import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export const SHOP_PAGE_SIZE = 6;

export type SortOrder = "price_asc" | "price_desc";

interface ShopViewState {
  activeFilter: string;
  visibleCount: number;
  searchOpen: boolean;
  searchQuery: string;
  filterOpen: boolean;
  budget: number;
  sortOrder: SortOrder;
  setActiveFilter: (activeFilter: string) => void;
  setVisibleCount: (visibleCount: number) => void;
  increaseVisibleCount: (amount: number) => void;
  setSearchOpen: (searchOpen: boolean) => void;
  toggleSearchOpen: () => void;
  setSearchQuery: (searchQuery: string) => void;
  setFilterOpen: (filterOpen: boolean) => void;
  setBudget: (budget: number) => void;
  setSortOrder: (sortOrder: SortOrder) => void;
}

export const useShopViewStore = create<ShopViewState>()(
  persist(
    (set) => ({
      activeFilter: "all",
      visibleCount: SHOP_PAGE_SIZE,
      searchOpen: false,
      searchQuery: "",
      filterOpen: false,
      budget: 1000000,
      sortOrder: "price_asc",
      setActiveFilter: (activeFilter) => set({ activeFilter }),
      setVisibleCount: (visibleCount) => set({ visibleCount }),
      increaseVisibleCount: (amount) =>
        set((state) => ({ visibleCount: state.visibleCount + amount })),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      toggleSearchOpen: () => set((state) => ({ searchOpen: !state.searchOpen })),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setFilterOpen: (filterOpen) => set({ filterOpen }),
      setBudget: (budget) => set({ budget }),
      setSortOrder: (sortOrder) => set({ sortOrder }),
    }),
    {
      name: "beauty-advisor-shop-view",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
