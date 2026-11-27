"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { Theme } from "@/lib/types";

// 설정은 헤더의 아바타 메뉴에서 진입
export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  // 테마는 클라이언트에서만 알 수 있으므로 hydration 이후에 렌더링
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <div className="flex max-w-xl flex-col gap-8">
      <h1 className="text-2xl font-semibold">설정</h1>

      <section className="flex items-center justify-between">
        <h2 className="font-medium">테마</h2>
        {mounted && (
          <SegmentedControl<Theme>
            aria-label="테마"
            value={(theme as Theme) ?? "system"}
            onChange={setTheme}
            options={[
              { value: "light", label: "라이트" },
              { value: "dark", label: "다크" },
              { value: "system", label: "시스템" },
            ]}
          />
        )}
      </section>

      <section className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
        LLM 키는 OBot에 주지 않아요.
      </section>
    </div>
  );
}
