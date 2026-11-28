"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";

interface ShowcaseStep {
  id: string;
  text: string;
  /** CSS selector for the element to spotlight. When omitted, the step is a
   * centered popup with nothing highlighted. */
  targetElement?: string;
  /** Navigate to this route (locale-aware) before showing the step. */
  route?: string;
  /** Custom label for the action button (defaults to "Next"/"Got it!"). */
  cta?: string;
  /** Emoji shown on centered popups (defaults to ✨). */
  icon?: string;
}

const STEPS: ShowcaseStep[] = [
  {
    id: "intro",
    text: "Explore your skin journey and settings here",
  },
  {
    id: "nav-routine",
    route: "/routine",
    targetElement: '[data-showcase="nav-routine"]',
    text: "Your personalized routine lives here",
  },
  {
    id: "nav-shop",
    targetElement: '[data-showcase="nav-shop"]',
    text: "Shop products picked for your skin",
  },
  {
    id: "nav-advisor",
    targetElement: '[data-showcase="nav-advisor"]',
    text: "Chat with your AI skin advisor",
  },
  {
    id: "nav-progress",
    targetElement: '[data-showcase="nav-progress"]',
    text: "Track how your skin changes over time",
  },
  {
    id: "nav-profile",
    targetElement: '[data-showcase="nav-profile"]',
    text: "Manage your account and settings",
  },
  {
    id: "weekly-checkin",
    route: "/progress",
    targetElement: '[data-showcase="weekly-checkin"]',
    text: "Upload this week's progress photo",
  },
  {
    id: "see-all-progress",
    route: "/progress",
    targetElement: '[data-showcase="see-all-progress"]',
    text: "See all your past progress check-ins",
  },
  {
    id: "shop-search-filter",
    route: "/shop",
    targetElement: '[data-showcase="shop-search"], [data-showcase="shop-filter"]',
    text: "Search and filter for the perfect products",
  },
  {
    id: "complete",
    text: "Your journey is complete",
    icon: "🎉",
    cta: "I want to use this app",
  },
];

type Coords = { top: number; left: number; width: number; height: number };

/** How far the spotlight halo extends past the target's bounding box. */
const SPOTLIGHT_PADDING = 14;

/** Union bounding box of every element matching `selector`, or null if none. */
function measure(selector: string): Coords | null {
  const els = Array.from(document.querySelectorAll<HTMLElement>(selector));
  if (els.length === 0) return null;
  const rects = els.map((el) => el.getBoundingClientRect());
  const top = Math.min(...rects.map((r) => r.top));
  const left = Math.min(...rects.map((r) => r.left));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  const right = Math.max(...rects.map((r) => r.right));
  return { top, left, width: right - left, height: bottom - top };
}

export function ShowcaseOverlay({ onComplete }: { onComplete: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [elementNotFound, setElementNotFound] = useState(false);

  const currentStep = STEPS[currentStepIndex];

  useEffect(() => {
    const step = STEPS[currentStepIndex];
    if (!step) return;

    if (step.route && pathname !== step.route) {
      router.replace(step.route);
    }

    if (!step.targetElement) {
      return;
    }

    const selector = step.targetElement;
    let cancelled = false;
    let retryCount = 0;
    let scrolled = false;
    const maxRetries = 20;

    const updateCoords = () => {
      if (cancelled) return;
      const found = measure(selector);
      if (found) {
        if (!scrolled) {
          scrolled = true;
          document
            .querySelector<HTMLElement>(selector)
            ?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
        setCoords(measure(selector) ?? found);
        setElementNotFound(false);
        retryCount = 0;
      } else if (retryCount < maxRetries) {
        retryCount++;
        setTimeout(updateCoords, 300);
      } else {
        setCoords(null);
        setElementNotFound(true);
      }
    };

    updateCoords();
    window.addEventListener("resize", updateCoords);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", updateCoords);
    };
  }, [currentStepIndex, pathname, router]);

  const isLast = currentStepIndex === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const showCenteredPopup = !currentStep?.targetElement || elementNotFound;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none">
      {showCenteredPopup ? (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="animate-in fade-in zoom-in relative mx-6 max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl duration-300">
            <div className="mb-3 text-3xl">{currentStep?.icon ?? "✨"}</div>
            <p className="mb-6 text-sm leading-relaxed font-medium text-canvas-ink">
              {currentStep?.text}
            </p>
            <button
              onClick={handleNext}
              className="w-full rounded-full bg-primary py-2 text-xs font-bold text-surface transition-transform active:scale-95"
            >
              {currentStep?.cta ?? (isLast ? "Got it!" : "Next")}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Black spotlight: a transparent cutout with a huge dark shadow around it */}
          {coords && (
            <div
              className="absolute transition-all duration-300"
              style={{
                top: coords.top - SPOTLIGHT_PADDING,
                left: coords.left - SPOTLIGHT_PADDING,
                width: coords.width + SPOTLIGHT_PADDING * 2,
                height: coords.height + SPOTLIGHT_PADDING * 2,
                borderRadius: "9999px",
                boxShadow:
                  "0 0 0 3px rgba(255,255,255,0.45), 0 0 26px 6px rgba(255,255,255,0.25), 0 0 0 9999px rgba(0,0,0,0.9)",
              }}
            />
          )}

          {/* Tooltip Card */}
          {coords && (
            <div
              className="animate-in fade-in slide-in-from-bottom-4 pointer-events-auto absolute max-w-[240px] rounded-2xl bg-white p-5 text-center shadow-2xl duration-300"
              style={{
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
              }}
            >
              <div className="mb-1 text-2xl">✨</div>
              <p className="mb-4 text-sm leading-relaxed font-medium text-canvas-ink">
                {currentStep.text}
              </p>
              <button
                onClick={handleNext}
                className="w-full rounded-full bg-primary py-2 text-xs font-bold text-surface transition-transform active:scale-95"
              >
                {isLast ? "Got it!" : "Next"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
