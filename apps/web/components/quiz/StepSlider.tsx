"use client";

import { cn } from "@/lib/cn";

interface StepSliderProps {
  value: number;
  onChange: (value: number) => void;
  steps: string[];
}

/** Discrete range input (e.g. "No / Rarely / Often / Habit") — used for the
 * smoking and alcohol routine questions. */
export function StepSlider({ value, onChange, steps }: StepSliderProps) {
  return (
    <div className="mb-[18px]">
      <input
        type="range"
        min={0}
        max={steps.length - 1}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
      <div className="mt-[7px] flex justify-between text-[11px] font-semibold text-canvas-ink-muted">
        {steps.map((label, i) => (
          <span key={label} className={cn(i === value && "text-canvas-ink")}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
