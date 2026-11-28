"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ScreenContainer } from "@/components/layout/ScreenContainer";
import { ProgressTrack } from "@/components/ui/ProgressTrack";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { QuizOptionGrid } from "@/components/quiz/QuizOptionGrid";
import { BudgetSlider } from "@/components/quiz/BudgetSlider";
import { ToggleRow } from "@/components/ui/ToggleRow";
import { buttonClassName } from "@/components/ui/Button";
import { getJSON } from "@/lib/api-client";
import { useQuizStore } from "@/lib/store/quiz-store";
import { useScanStore } from "@/lib/store/scan-store";
import type { Goal } from "@/types/quiz";
import type { PriceRange } from "@/app/api/products/price-range/route";

const GOALS: Goal[] = ["Clear Skin", "Anti-Aging", "Even Tone", "Hydration"];
const OPTION_KEYS: Record<Goal, string> = {
  "Clear Skin": "clearSkin",
  "Anti-Aging": "antiAging",
  "Even Tone": "evenTone",
  Hydration: "hydration",
};

const FALLBACK_RANGE: PriceRange = { min: 10000, max: 1000000 };

export default function QuizGoalsPage() {
  const t = useTranslations("quiz");
  const goal = useQuizStore((s) => s.goal);
  const setGoal = useQuizStore((s) => s.setGoal);
  const budget = useQuizStore((s) => s.budget);
  const setBudget = useQuizStore((s) => s.setBudget);
  const lifestylePreferences = useQuizStore((s) => s.lifestylePreferences);
  const toggleLifestylePreference = useQuizStore((s) => s.toggleLifestylePreference);
  const [range, setRange] = useState<PriceRange>(FALLBACK_RANGE);
  // A weekly "Recheck Your Skin" re-quiz (see app/[locale]/scan/report/page.tsx)
  // reuses this exact same as-is questionnaire, but only re-asks climate on
  // step 4 — budget/preferences were already set during the original
  // onboarding and aren't re-asked on every check-in (their existing values
  // are still submitted unchanged at the end of this flow, just not
  // re-editable here).
  const isCheckIn = useScanStore((s) => s.origin) === "checkin";

  useEffect(() => {
    if (isCheckIn) return;
    let cancelled = false;
    getJSON<PriceRange>("/api/products/price-range").then((fetched) => {
      if (cancelled) return;
      setRange(fetched);
      const current = useQuizStore.getState().budget;
      const clamped = Math.min(Math.max(current, fetched.min), fetched.max);
      if (clamped !== current) setBudget(clamped);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ScreenContainer>
      <div className="mb-[6px] text-[10.5px] font-semibold tracking-[1.5px] text-text-faint uppercase">
        {t("stepOf", { step: 5, section: t("skinProfile") })}
      </div>
      <ProgressTrack percent={100} />
      <h2 className="mb-1.5 font-display text-[22px] font-semibold text-canvas-ink">
        {t("goals.title")}
      </h2>
      <p className="mb-[18px] text-[12.5px] leading-relaxed text-canvas-ink-muted">
        {t("goals.subtitle")}
      </p>

      <SectionTitle>{t("goals.mainGoal")}</SectionTitle>
      <QuizOptionGrid
        options={GOALS.map((v) => ({ value: v, label: t(`goals.options.${OPTION_KEYS[v]}`) }))}
        value={goal}
        onChange={setGoal}
      />

      {!isCheckIn && (
        <>
          <SectionTitle>{t("lifestyle.monthlyBudget")}</SectionTitle>
          <BudgetSlider value={budget} onChange={setBudget} min={range.min} max={range.max} />

          <SectionTitle
            action={<span className="italic">{t("lifestyle.productPreferencesHint")}</span>}
          >
            {t("lifestyle.productPreferences")}
          </SectionTitle>
          <ToggleRow
            label={t("lifestyle.healthyClearProtectedSkin")}
            checked={lifestylePreferences.healthyClearProtectedSkin}
            onChange={() => toggleLifestylePreference("healthyClearProtectedSkin")}
          />
          <ToggleRow
            label={t("lifestyle.naturalFreshEffortlessAppearance")}
            checked={lifestylePreferences.naturalFreshEffortlessAppearance}
            onChange={() => toggleLifestylePreference("naturalFreshEffortlessAppearance")}
          />
          <ToggleRow
            label={t("lifestyle.practicalComfortableAffordableProducts")}
            checked={lifestylePreferences.practicalComfortableAffordableProducts}
            onChange={() => toggleLifestylePreference("practicalComfortableAffordableProducts")}
          />
        </>
      )}

      <div className="flex-1" />
      {goal ? (
        <Link href="/analyzing" className={buttonClassName({ className: "block w-full" })}>
          {t("goals.buildRoutine")}
        </Link>
      ) : (
        <span className={buttonClassName({ className: "block w-full", disabled: true })}>
          {t("goals.buildRoutine")}
        </span>
      )}
    </ScreenContainer>
  );
}
