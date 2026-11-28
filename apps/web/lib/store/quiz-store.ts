import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  DEFAULT_QUIZ_ANSWERS,
  type Concern,
  type QuizAnswers,
  type Sensitivity,
} from "@/types/quiz";

interface QuizState extends QuizAnswers {
  // 0-3 steps ("No" / "Rarely" / "Often" / "Habit") — not part of
  // QuizAnswers since they aren't submitted to the matching service yet,
  // just captured for the lifestyle questionnaire itself.
  smokingRoutine: number;
  alcoholRoutine: number;
  setSkinType: (skinType: QuizAnswers["skinType"]) => void;
  toggleConcern: (concern: Concern) => void;
  toggleSensitivity: (sensitivity: Sensitivity) => void;
  setClimate: (climate: QuizAnswers["climate"]) => void;
  setBudget: (budget: number) => void;
  toggleLifestylePreference: (key: keyof QuizAnswers["lifestylePreferences"]) => void;
  setGoal: (goal: QuizAnswers["goal"]) => void;
  setSmokingRoutine: (value: number) => void;
  setAlcoholRoutine: (value: number) => void;
  reset: () => void;
}

export const useQuizStore = create<QuizState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_QUIZ_ANSWERS,
      smokingRoutine: 0,
      alcoholRoutine: 0,
      setSkinType: (skinType) => set({ skinType }),
      toggleConcern: (concern) => {
        const concerns = get().concerns.includes(concern)
          ? get().concerns.filter((c) => c !== concern)
          : [...get().concerns, concern];
        set({ concerns });
      },
      toggleSensitivity: (sensitivity) => {
        const current = get().sensitivities;
        const isSelected = current.includes(sensitivity);

        if (sensitivity === "None of these") {
          set({ sensitivities: isSelected ? [] : [sensitivity] });
          return;
        }

        set({
          sensitivities: isSelected
            ? current.filter((s) => s !== sensitivity)
            : [...current.filter((s) => s !== "None of these"), sensitivity],
        });
      },
      setClimate: (climate) => set({ climate }),
      setBudget: (budget) => set({ budget }),
      toggleLifestylePreference: (key) =>
        set({
          lifestylePreferences: {
            ...get().lifestylePreferences,
            [key]: !get().lifestylePreferences[key],
          },
        }),
      setGoal: (goal) => set({ goal }),
      setSmokingRoutine: (value) => set({ smokingRoutine: value }),
      setAlcoholRoutine: (value) => set({ alcoholRoutine: value }),
      reset: () => set({ ...DEFAULT_QUIZ_ANSWERS, smokingRoutine: 0, alcoholRoutine: 0 }),
    }),
    {
      name: "beauty-advisor-quiz-answers",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
