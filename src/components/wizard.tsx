"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { XIcon, ArrowLeftIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

// 진행 바 + 뒤로/취소 + 하단 버튼 + 단계 간 입력값 보관
// 입력값 관리가 복잡해지면 Zustand + sessionStorage 로 옮길 것

export interface WizardStep {
  href: string;
  label: string;
}

type DraftContextValue<T> = {
  draft: T;
  setDraft: (patch: Partial<T>) => void;
};

const DraftContext = createContext<DraftContextValue<unknown> | null>(null);

export function useWizardDraft<T>() {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error("useWizardDraft must be used inside <Wizard>");
  return ctx as DraftContextValue<T>;
}

interface WizardProps<T> {
  title: string;
  steps: WizardStep[];
  cancelHref: string;
  initialDraft: T;
  children: React.ReactNode;
}

export function Wizard<T extends object>({
  title,
  steps,
  cancelHref,
  initialDraft,
  children,
}: WizardProps<T>) {
  const pathname = usePathname();
  const [draft, setDraftState] = useState<T>(initialDraft);
  const setDraft = (patch: Partial<T>) =>
    setDraftState((prev) => ({ ...prev, ...patch }));

  const index = Math.max(
    0,
    steps.findIndex((s) => pathname.startsWith(s.href)),
  );
  const prev = steps[index - 1];
  const next = steps[index + 1];
  const progress = ((index + 1) / steps.length) * 100;

  return (
    <DraftContext.Provider
      value={{ draft, setDraft } as DraftContextValue<unknown>}
    >
      <div className="flex flex-1 flex-col">
        <header className="border-b">
          <div className="mx-auto flex h-14 max-w-2xl items-center gap-3 px-4">
            {prev ? (
              <Link href={prev.href} aria-label="뒤로" className={buttonVariants({ variant: "ghost", size: "icon" })}>
                <ArrowLeftIcon />
              </Link>
            ) : (
              <span className="size-8" />
            )}
            <p className="flex-1 text-center text-sm font-medium">
              {title} · {index + 1}/{steps.length} {steps[index].label}
            </p>
            <Link href={cancelHref} aria-label="취소" className={buttonVariants({ variant: "ghost", size: "icon" })}>
              <XIcon />
            </Link>
          </div>
          <div className="h-1 bg-muted">
            <div
              className="h-full bg-primary transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
          {children}
        </main>

        {/* 마지막 단계(확인)는 페이지에서 직접 제출 버튼을 렌더링 */}
        {next && (
          <footer className="border-t">
            <div className="mx-auto flex max-w-2xl justify-end px-4 py-4">
              <Link href={next.href} className={buttonVariants({ size: "lg" })}>
                다음
              </Link>
            </div>
          </footer>
        )}
      </div>
    </DraftContext.Provider>
  );
}
