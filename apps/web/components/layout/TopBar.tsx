"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter, Link } from "@/i18n/navigation";
import { getRouteMeta, isGuestLockedRoute } from "@/lib/route-meta";
import { useCartStore } from "@/lib/store/cart-store";
import { useSavedStore } from "@/lib/store/saved-store";
import { useAuthStore } from "@/lib/store/auth-store";
import { useChatUIStore } from "@/lib/store/chat-ui-store";
import { useCartUIStore } from "@/lib/store/cart-ui-store";
import { useScanStore } from "@/lib/store/scan-store";
import { consumeSignedInFromGate, clearSignedInFromGate } from "@/lib/auth/signin-handoff";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { HistoryIcon, ClearChatIcon, CartIcon, BackIcon } from "@/components/layout/TabIcons";

// The header fades and collapses together over this scroll distance, so by
// the time it's fully transparent it has also given its height back to the
// page content below (the content area is `flex-1`, so it grows to fill the
// freed space — the page reads as full screen once the header is gone).
const HEADER_FADE_DISTANCE = 180;
const PRODUCT_NAV_KEY = "beauty-advisor-product-from-app";
const noopSubscribe = () => () => {};

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations("nav");
  const meta = getRouteMeta(pathname);
  const user = useAuthStore((s) => s.user);
  const sessionExpired = useAuthStore((s) => s.sessionExpired);
  const scanResult = useScanStore((s) => s.result);
  const cartCount = useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.quantity, 0)
  );
  // /shop?filter=saved reuses the Shop route but reads as its own screen —
  // its own title and a back button, same as /shop/matched.
  const isSavedFilter = pathname === "/shop" && searchParams.get("filter") === "saved";
  // Guests landing on Welcome straight from "Continue as Guest" get a back
  // button so they can return to Sign In; direct/returning arrivals don't.
  const isWelcomeFromGuest =
    pathname === "/welcome" && searchParams.get("from") === "guest";
  const titleKey = isSavedFilter ? "savedProducts" : meta.titleKey;
  const isProductDetail = pathname.startsWith("/product/");
  const productHistorySnapshot = useSyncExternalStore(
    noopSubscribe,
    () =>
      isProductDetail &&
      (sessionStorage.getItem(PRODUCT_NAV_KEY) === "1" || document.referrer.length > 0)
        ? "back"
        : "no-back",
    () => "no-back"
  );
  // Any of these overrides every other chrome rule for this bar — no back
  // button, no action button (cart/clear chat/etc.), no bottom tab bar
  // (see TabBarGate) — just the title and nothing else.
  const isLockedOut = sessionExpired || (isGuestLockedRoute(pathname) && !user);
  const isNoScanReport = pathname === "/scan/report" && !scanResult;
  const showBack =
    !isLockedOut &&
    !isNoScanReport &&
    (!isProductDetail || productHistorySnapshot === "back") &&
    (isSavedFilter || meta.showBack || isWelcomeFromGuest);
  // Shortcut to the saved-products view, shown only on the main Shop
  // Products screen (not when already viewing it via ?filter=saved).
  const showSavedShortcut = pathname === "/shop" && !isSavedFilter;
  // On the live AI Advisor screen, the cart icon slot is replaced by
  // Clear Chat + Conversation History buttons instead.
  const isChatScreen = pathname === "/chat";
  const isCartScreen = pathname === "/cart";
  const showCart = meta.showCart && !isChatScreen && !isLockedOut;
  const requestClear = useChatUIStore((s) => s.requestClear);
  const canClear = useChatUIStore((s) => s.canClear);
  const requestEmptyCart = useCartUIStore((s) => s.requestEmpty);
  const canEmptyCart = useCartUIStore((s) => s.canEmpty);
  const emptySaved = useSavedStore((s) => s.emptySaved);
  const savedProductIds = useSavedStore((s) => s.productIds);
  const [showEmptySavedConfirm, setShowEmptySavedConfirm] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  // The language switcher only makes sense before a session exists — on
  // Profile it lives in the page body instead (its own "Change Language"
  // section, above Account).
  const isLoginScreen = pathname === "/login";

  // A guest who signs in from a gated screen should not be sent Back to the
  // /login they were bounced to at the root. Any real navigation since then
  // means the handoff no longer applies, so drop it on every path change.
  useEffect(() => {
    clearSignedInFromGate();
  }, [pathname]);

  useEffect(() => {
    const handleProductLinkClick = (event: MouseEvent) => {
      const target = event.target;
      const anchor = target instanceof Element ? target.closest("a") : null;
      if (anchor?.getAttribute("href")?.includes("/product/")) {
        sessionStorage.setItem(PRODUCT_NAV_KEY, "1");
      }
    };

    document.addEventListener("click", handleProductLinkClick, true);
    return () => document.removeEventListener("click", handleProductLinkClick, true);
  }, []);

  useEffect(() => {
    if (!isProductDetail) sessionStorage.removeItem(PRODUCT_NAV_KEY);
  }, [isProductDetail]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    // Natural height, measured before any collapsing is applied — the
    // collapse animates from this down to 0 so the header's box (and the
    // layout space it reserves) shrinks away in step with its opacity.
    header.style.setProperty("height", "");
    const naturalHeight = header.offsetHeight;
    header.style.setProperty("opacity", "1");
    header.style.setProperty("overflow", "hidden");

    const scrollables = Array.from(
      document.querySelectorAll<HTMLElement>("[data-scroll-restore]")
    );
    const lastTops = new Map<HTMLElement, number>();
    let frame = 0;
    // Accumulated collapse distance (0..HEADER_FADE_DISTANCE) — driven by
    // scroll *delta*, not by an instantaneous up/down snap. Real scrolling
    // (trackpad/touch momentum) constantly produces tiny direction
    // reversals frame to frame; snapping the header fully open on every
    // one of those made it flicker. Accumulating delta instead means a
    // 1px reversal only nudges the header back by 1px, not all the way.
    let collapse = 0;

    const apply = () => {
      frame = 0;
      const opacity = 1 - collapse / HEADER_FADE_DISTANCE;
      header.style.setProperty("opacity", String(opacity));
      header.style.setProperty("height", `${naturalHeight * opacity}px`);
      header.style.setProperty("padding-top", `${14 * opacity}px`);
      header.style.setProperty("padding-bottom", `${14 * opacity}px`);
      header.style.setProperty("border-bottom-width", opacity > 0 ? "1px" : "0px");
    };

    const updateProgress = (element: HTMLElement) => {
      const top = element.scrollTop;
      const previousTop = lastTops.get(element) ?? top;
      lastTops.set(element, top);

      collapse = Math.min(HEADER_FADE_DISTANCE, Math.max(0, collapse + (top - previousTop)));
      // At the very top of the page the header is always fully visible,
      // regardless of any drift accumulated from bounce/overscroll.
      if (top <= 0) collapse = 0;

      if (!frame) frame = requestAnimationFrame(apply);
    };

    const listeners = scrollables.map((element) => {
      const onScroll = () => updateProgress(element);
      element.addEventListener("scroll", onScroll, { passive: true });
      return { element, onScroll };
    });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      listeners.forEach(({ element, onScroll }) => {
        element.removeEventListener("scroll", onScroll);
      });
    };
  }, [pathname]);

  function handleBack() {
    if (consumeSignedInFromGate()) {
      router.push("/routine");
      return;
    }
    router.back();
  }

  return (
    <header
      ref={headerRef}
      className="flex items-center gap-[10px] border-b border-border bg-primary px-[18px] py-[14px] transition-[opacity,height,padding,border-bottom-width] duration-150"
    >
      {showBack && (
        <button
          type="button"
          onClick={handleBack}
          aria-label="Back"
          className="flex h-[30px] w-[30px] shrink-0 items-center justify-center text-surface"
        >
          <BackIcon className="h-5 w-5" />
        </button>
      )}
      <h1 className="flex-1 text-[13.5px] font-semibold tracking-[0.4px] text-surface uppercase">
        {/* /routine keeps its own title even when the session has died — its
            body is what communicates the expired state. */}
        {sessionExpired && pathname !== "/routine" ? t("sessionExpired") : t(titleKey)}
      </h1>
      {!isLockedOut && showSavedShortcut && (
        <Link
          href="/shop?filter=saved"
          aria-label="All Saved Products"
          className="flex h-[30px] shrink-0 items-center justify-center rounded-full border border-surface/30 bg-primary px-2.5 text-[10px] font-bold uppercase tracking-[0.3px] text-surface"
        >
          {t("allSavedProducts")}
        </Link>
      )}
      {isLockedOut ? (
        <div className="h-[30px] w-[30px] shrink-0" />
      ) : isLoginScreen ? (
        <LocaleSwitcher />
      ) : isChatScreen ? (
        <>
          <button
            type="button"
            onClick={requestClear}
            disabled={!canClear}
            aria-label="Clear Chat"
            className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-surface/30 bg-primary text-surface disabled:opacity-40"
          >
            <ClearChatIcon className="h-4 w-4" />
          </button>
          <Link
            href="/chat/history"
            aria-label="Conversation History"
            className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-surface/30 bg-primary text-surface"
          >
            <HistoryIcon className="h-4 w-4" />
          </Link>
        </>
      ) : isCartScreen ? (
        <button
          type="button"
          onClick={requestEmptyCart}
          disabled={!canEmptyCart}
          aria-label="Empty Cart"
          className="flex h-[30px] shrink-0 items-center gap-1.5 rounded-full border border-surface/30 bg-primary px-2.5 text-[10px] font-bold uppercase tracking-[0.3px] text-surface disabled:opacity-40"
        >
          <ClearChatIcon className="h-3.5 w-3.5" />
          Empty Cart
        </button>
      ) : isSavedFilter && savedProductIds.length > 0 ? (
        <button
          type="button"
          onClick={() => setShowEmptySavedConfirm(true)}
          aria-label="Empty Saved"
          className="flex h-[30px] shrink-0 items-center gap-1.5 rounded-full border border-surface/30 bg-primary px-2.5 text-[10px] font-bold uppercase tracking-[0.3px] text-warn disabled:opacity-40"
        >
          <ClearChatIcon className="h-3.5 w-3.5" />
          {t("emptySaved")}
        </button>
      ) : showCart ? (
        <Link
          href="/cart"
          aria-label="Cart"
          className="relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-surface/30 bg-primary text-surface"
        >
          <CartIcon className="h-4 w-4" />
          {cartCount > 0 && (
            <span className="absolute -top-[5px] -right-[5px] flex h-4 min-w-4 items-center justify-center rounded-full bg-surface px-[3px] font-mono text-[9px] font-bold text-primary">
              {cartCount}
            </span>
          )}
        </Link>
      ) : (
        <div className="h-[30px] w-[30px] shrink-0" />
      )}
      {showEmptySavedConfirm && (
        <ConfirmDialog
          title="Empty Saved?"
          message="Are you sure you want to remove all saved products?"
          confirmLabel="Empty Saved"
          cancelLabel="Cancel"
          onCancel={() => setShowEmptySavedConfirm(false)}
          onConfirm={async () => {
            setShowEmptySavedConfirm(false);
            await emptySaved();
          }}
        />
      )}
    </header>
  );
}
