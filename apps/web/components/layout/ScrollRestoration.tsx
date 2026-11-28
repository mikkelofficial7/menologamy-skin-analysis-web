"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { usePathname } from "@/i18n/navigation";

const STORAGE_PREFIX = "product-scroll:";

export function ScrollRestoration() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const previousPathname = useRef(pathname);
  const previousRouteKey = useRef(routeKey);

  useEffect(() => {
    const capture = () => {
      const positions: Record<string, number> = {};
      document.querySelectorAll<HTMLElement>("[data-scroll-restore]").forEach((element) => {
        const key = element.dataset.scrollRestore;
        if (key) positions[key] = element.scrollTop;
      });
      try {
        sessionStorage.setItem(STORAGE_PREFIX + routeKey, JSON.stringify(positions));
      } catch {
        return;
      }
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      const anchor = target instanceof Element ? target.closest("a") : null;
      if (anchor?.getAttribute("href")?.includes("/product/")) capture();
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [routeKey]);

  useEffect(() => {
    const previous = previousPathname.current;
    const previousKey = previousRouteKey.current;
    if (previousKey === routeKey) return;
    previousPathname.current = pathname;
    previousRouteKey.current = routeKey;
    if (!previous.startsWith("/product/")) return;

    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(STORAGE_PREFIX + routeKey);
      if (stored) sessionStorage.removeItem(STORAGE_PREFIX + routeKey);
    } catch {
      return;
    }
    if (!stored) return;

    let positions: Record<string, number>;
    try {
      positions = JSON.parse(stored) as Record<string, number>;
    } catch {
      return;
    }

    const setAll = () => {
      document.querySelectorAll<HTMLElement>("[data-scroll-restore]").forEach((element) => {
        const key = element.dataset.scrollRestore;
        const top = key ? positions[key] : undefined;
        if (top != null) element.scrollTop = top;
      });
    };

    let attempts = 0;
    let settled = false;
    const apply = () => {
      let waiting = false;
      document.querySelectorAll<HTMLElement>("[data-scroll-restore]").forEach((element) => {
        const key = element.dataset.scrollRestore;
        const top = key ? positions[key] : undefined;
        if (top == null) return;
        if (element.scrollHeight - element.clientHeight < top && attempts < 120) {
          waiting = true;
          return;
        }
        element.scrollTop = top;
      });
      if (waiting) {
        attempts += 1;
        requestAnimationFrame(apply);
        return;
      }
      if (settled) return;
      settled = true;
      window.setTimeout(setAll, 0);
      window.setTimeout(setAll, 100);
    };

    requestAnimationFrame(apply);
  }, [pathname, routeKey]);

  return null;
}
