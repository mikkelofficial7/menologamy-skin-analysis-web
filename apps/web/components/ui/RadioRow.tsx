import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface RadioRowProps {
  label: ReactNode;
  checked: boolean;
  onSelect: () => void;
  className?: string;
}

export function RadioRow({ label, checked, onSelect, className }: RadioRowProps) {
  return (
    <div
      onClick={onSelect}
      role="radio"
      aria-checked={checked}
      className={cn(
        "mb-[9px] flex items-center gap-2.5 rounded-xl border border-border bg-surface px-[13px] py-3 text-[13px] font-semibold text-text",
        className
      )}
    >
      <span
        className={cn(
          "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border",
          checked ? "border-primary" : "border-border"
        )}
      >
        {checked && <span className="h-[10px] w-[10px] rounded-full bg-primary" />}
      </span>
      <span>{label}</span>
    </div>
  );
}
