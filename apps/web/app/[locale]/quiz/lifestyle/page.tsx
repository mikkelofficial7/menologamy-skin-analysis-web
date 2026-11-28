"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ScreenContainer } from "@/components/layout/ScreenContainer";
import { ProgressTrack } from "@/components/ui/ProgressTrack";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { QuizOptionGrid } from "@/components/quiz/QuizOptionGrid";
import { StepSlider } from "@/components/quiz/StepSlider";
import { buttonClassName } from "@/components/ui/Button";
import { useQuizStore } from "@/lib/store/quiz-store";
import type { Climate } from "@/types/quiz";

export default function QuizLifestylePage() {
  const t = useTranslations("quiz");
  const tc = useTranslations("common");
  const { climate, smokingRoutine, alcoholRoutine, setClimate, setSmokingRoutine, setAlcoholRoutine } =
    useQuizStore();

  return (
    <ScreenContainer>
      <div className="mb-[6px] text-[10.5px] font-semibold tracking-[1.5px] text-text-faint uppercase">
        {t("stepOf", { step: 4, section: t("lifestylePreferences") })}
      </div>
      <ProgressTrack percent={80} />
      <h2 className="mb-1.5 font-display text-[22px] font-semibold text-canvas-ink">
        {t("lifestyle.title")}
      </h2>
      <p className="mb-[18px] text-[12.5px] leading-relaxed text-canvas-ink-muted">
        {t("lifestyle.subtitle")}
      </p>

      <SectionTitle>{t("lifestyle.climate")}</SectionTitle>
      <QuizOptionGrid<Climate>
        options={[
          { value: "Humid", label: t("lifestyle.climateHumid") },
          { value: "Dry", label: t("lifestyle.climateDry") },
          { value: "Cold", label: t("lifestyle.climateCold") },
          { value: "Hot", label: t("lifestyle.climateHot") },
          { value: "Warm", label: t("lifestyle.climateWarm") },
          { value: "Rainy", label: t("lifestyle.climateRainy") },
          { value: "Windy", label: t("lifestyle.climateWindy") },
        ]}
        value={climate}
        onChange={setClimate}
        columns={3}
      />

      <SectionTitle>{t("lifestyle.smokingRoutine")}</SectionTitle>
      <StepSlider
        value={smokingRoutine}
        onChange={setSmokingRoutine}
        steps={[
          t("lifestyle.routineStepNo"),
          t("lifestyle.routineStepRarely"),
          t("lifestyle.routineStepOften"),
          t("lifestyle.routineStepHabit"),
        ]}
      />

      <SectionTitle>{t("lifestyle.alcoholRoutine")}</SectionTitle>
      <StepSlider
        value={alcoholRoutine}
        onChange={setAlcoholRoutine}
        steps={[
          t("lifestyle.routineStepNo"),
          t("lifestyle.routineStepRarely"),
          t("lifestyle.routineStepOften"),
          t("lifestyle.routineStepHabit"),
        ]}
      />

      <div className="flex-1" />
      <Link href="/quiz/goals" className={buttonClassName({ className: "block w-full" })}>
        {tc("continue")}
      </Link>
    </ScreenContainer>
  );
}
