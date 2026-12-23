"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "cn";

interface SelectProps<T extends string> {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
  "aria-label": string;
}

// 이름 · 값 칸의 오른쪽 선택 상자. OS 기본 목록 대신 카드 모양 목록을 연다 (피그마에 없어 직접 디자인)
export function Select<T extends string>({ value, options, onChange, className, ...props }: SelectProps<T>) {
  return (
    <BaseSelect.Root
      items={options}
      value={value}
      onValueChange={(next) => {
        if (next !== null && next !== value) onChange(next);
      }}
      modal={false}
    >
      <BaseSelect.Trigger
        aria-label={props["aria-label"]}
        className={cn(
          "-mr-2 flex h-9 min-w-0 cursor-pointer items-center gap-1.5 rounded-[10px] px-2 text-[15px] text-app-body focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          className,
        )}
      >
        <BaseSelect.Value className="truncate" />
        <BaseSelect.Icon className="shrink-0 text-app-muted transition-transform data-popup-open:rotate-180">
          <ChevronDown size={16} aria-hidden />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner align="end" sideOffset={6} collisionPadding={16} alignItemWithTrigger={false} className="z-40 outline-none">
          <BaseSelect.Popup className="max-h-[min(280px,var(--available-height))] max-w-[var(--available-width)] min-w-[max(180px,var(--anchor-width))] overflow-y-auto rounded-[14px] border border-app-outline bg-app-surface p-1.5 leading-[1.4] shadow-lg outline-none">
            <BaseSelect.List>
              {options.map((o) => (
                <BaseSelect.Item
                  key={o.value}
                  value={o.value}
                  className="flex min-h-10 cursor-pointer items-center justify-between gap-4 rounded-[9px] px-3 py-2 text-[15px] text-app-body outline-none data-highlighted:bg-app-soft data-selected:font-semibold data-selected:text-app-text"
                >
                  <BaseSelect.ItemText className="min-w-0 wrap-anywhere">{o.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="shrink-0 text-app-accent">
                    <Check size={16} aria-hidden />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
