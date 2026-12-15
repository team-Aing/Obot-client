"use client";

import { cn } from "cn";

// Figma "Segmented": 말투, 기간, 테마, 임베딩 API 선택
interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  "aria-label"?: string;
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      data-slot="segmented-control"
      className={cn("flex gap-1 rounded-[10px] bg-app-seg-bg p-1", className)}
      {...props}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex h-9 flex-1 items-center justify-center rounded-[8px] px-3 text-sm leading-[1.4] font-medium text-app-muted transition-colors",
            value === option.value &&
              "bg-app-raised font-semibold text-app-text drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export { SegmentedControl };
