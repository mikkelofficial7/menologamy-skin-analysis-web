"use client";

import { useEffect, useState } from "react";
import { ReactNode } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { ShowcaseOverlay } from "./ShowcaseOverlay";
import { getJSON, postJSON } from "@/lib/api-client";
import { useAuthStore } from "@/lib/store/auth-store";

// The tour's steps all target the main app's tab bar / nav icons (see
// ShowcaseOverlay's STEPS) — none of that chrome exists on pre-onboarding
// screens like /welcome or /scan. So this only ever *starts* the tour from
// /routine (an allow-list, not an exclude-list — a route-by-route exclude
// list means every new onboarding screen added later would need updating
// too, and missed one of exactly this bug). Once running, the tour's own
// steps navigate to /progress, /shop, etc. via ShowcaseOverlay's `route`
// field — that must NOT be treated as a fresh pathname to gate on, so the
// check below short-circuits immediately while showcaseActive is already
// true and leaves those step navigations alone.
const SHOWCASE_START_ROUTE = "/routine";

export function ShowcaseProvider({ children }: { children: ReactNode }) {
  const [showcaseActive, setShowcaseActive] = useState(false);
  const user = useAuthStore((s) => s.user);
  const loaded = useAuthStore((s) => s.loaded);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loaded) return;
    if (showcaseActive) return;
    if (pathname !== SHOWCASE_START_ROUTE) return;

    // If we are logged in, check the database flag
    if (user) {
      getJSON("/api/showcase").then((data: any) => {
        if (data && data.hasSeenShowcase === false) {
          setShowcaseActive(true);
        }
      }).catch((err) => {
        console.error("Showcase fetch failed:", err);
      });
    }
  }, [loaded, user, pathname, showcaseActive]);

  const handleComplete = async () => {
    await postJSON("/api/showcase").catch(() => {});
    setShowcaseActive(false);
    // Finish on the routine screen. `replace` keeps the tour from leaving
    // history entries behind, so Back won't re-enter the showcase steps.
    router.replace("/routine");
  };

  return (
    <>
      {children}
      {showcaseActive && (
        <ShowcaseOverlay onComplete={handleComplete} />
      )}
    </>
  );
}
