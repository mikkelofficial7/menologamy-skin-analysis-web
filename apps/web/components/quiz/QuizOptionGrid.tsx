"use client";

import { cn } from "@/lib/cn";

interface Option<T extends string> {
  value: T;
  label: string;
}

interface QuizOptionGridProps<T extends string> {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: 2 | 3;
}

/** Single-select grid (2 columns by default) — used for skin type, goals, and climate. */
export function QuizOptionGrid<T extends string>({
  options,
  value,
  onChange,
  columns = 2,
}: QuizOptionGridProps<T>) {
  return (
    <div className={cn("mb-5 grid gap-[10px]", columns === 3 ? "grid-cols-3" : "grid-cols-2")}>
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "rounded-[14px] border px-[10px] py-4 text-center text-[13px] font-semibold select-none",
              selected
                ? "border-primary bg-primary-dim text-text"
                : "border-border bg-surface text-text"
            )}
          >
            <div
              className={cn(
                "mx-auto mb-[10px] flex h-8 w-8 items-center justify-center rounded-[9px] border border-border text-[15px] font-extrabold",
                selected ? "border-primary bg-primary text-surface" : "bg-surface-2"
              )}
            >
              {selected ? "✓" : ""}
            </div>
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
