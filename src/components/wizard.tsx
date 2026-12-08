"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { josa } from "@/lib/text";

// Figma 단계 화면 틀: 왼쪽 위 뒤로(이전 단계 이름) · 오른쪽 위 취소 · "n / N" + 진행 막대
// 입력값 관리가 복잡해지면 Zustand + sessionStorage 로 옮길 것

export interface WizardStep {
  href: string;
  label: string;
}

type DraftPatch<T> = Partial<T> | ((prev: T) => Partial<T>);

type DraftContextValue<T> = {
  draft: T;
  setDraft: (patch: DraftPatch<T>) => void;
};

const DraftContext = createContext<DraftContextValue<unknown> | null>(null);

export function useWizardDraft<T>() {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error("useWizardDraft must be used inside <Wizard>");
  return ctx as DraftContextValue<T>;
}

interface WizardProps<T> {
  title: string; // 취소 확인 창에 쓰임: "{title}를 그만둘까요?"
  steps: WizardStep[];
  cancelHref: string;
  initialDraft: T;
  /** true 면 아래에 "다음" 버튼을 붙인다. false 면 각 단계 페이지가 직접 버튼을 그린다 */
  autoNext?: boolean;
  /** "bot": Figma 봇 만들기 틀 (첫 단계에 로고 + 제목, 보라색 뒤로/취소, 굵은 진행 막대) */
  variant?: "default" | "bot";
  children: React.ReactNode;
}

export function Wizard<T extends object>({
  title,
  steps,
  cancelHref,
  initialDraft,
  autoNext = true,
  variant = "default",
  children,
}: WizardProps<T>) {
  const bot = variant === "bot";
  const pathname = usePathname();
  const router = useRouter();
  const [draft, setDraftState] = useState<T>(initialDraft);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const setDraft = useCallback(
    (patch: DraftPatch<T>) =>
      setDraftState((prev) => ({ ...prev, ...(typeof patch === "function" ? patch(prev) : patch) })),
    [],
  );

  const index = Math.max(
    0,
    steps.findIndex((s) => pathname.startsWith(s.href)),
  );
  const prev = steps[index - 1];
  const next = steps[index + 1];

  return (
    <DraftContext.Provider value={{ draft, setDraft } as DraftContextValue<unknown>}>
      <div className={cn("relative min-h-dvh flex-1 pb-20 leading-[1.2]", bot ? "bg-bot-bg" : "bg-canvas")}>
        {prev ? (
          <Link
            href={prev.href}
            className={cn(
              "absolute left-4 flex items-center",
              bot
                ? "top-[19px] gap-[7px] text-[15.55px] text-app-purple sm:left-8"
                : "top-[44px] gap-2.5 text-[15.77px] text-app-back sm:left-[54px]",
            )}
          >
            {bot ? (
              <Image unoptimized src="/icons/chevron-left-purple.svg" alt="" width={9.18} height={17.54} />
            ) : (
              <Image unoptimized src="/icons/chevron-left.svg" alt="" width={8} height={14} />
            )}
            {prev.label}
          </Link>
        ) : (
          bot && <WizardBrand title={title} />
        )}
        <button
          type="button"
          onClick={() => setConfirmCancel(true)}
          className={cn(
            "absolute right-4",
            bot ? "top-[19px] text-[15px] text-app-purple sm:right-8" : "top-[44px] text-[15.42px] text-app-back sm:right-[54px]",
          )}
        >
          취소
        </button>

        <div className={cn("flex flex-col items-center", bot ? "pt-[104px]" : "pt-[92px]")}>
          <p className={cn("text-app-muted", bot ? "text-sm" : "text-[13px]")}>
            {index + 1} / {steps.length}
          </p>
          <ol
            className={cn("flex", bot ? "mt-[17px] gap-[5px]" : "mt-[13px] gap-[5px]")}
            aria-label={`${steps.length}단계 중 ${index + 1}단계`}
          >
            {steps.map((step, i) => (
              <li
                key={step.href}
                className={cn(
                  "rounded-full",
                  bot ? "h-1 w-12" : "h-[3px] w-9",
                  (bot ? i <= index : i === index) ? "bg-app-btn" : "bg-app-disabled",
                )}
              />
            ))}
          </ol>
        </div>

        <main className="mx-auto w-full px-4">{children}</main>

        {autoNext && next && (
          <div className="mt-10 flex justify-center">
            <Link href={next.href} className={buttonVariants({ size: "lg" })}>
              다음
            </Link>
          </div>
        )}
      </div>

      <Modal
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={`${title}${josa(title, "을", "를")} 그만둘까요?`}
        description={
          <>
            지금까지 고르고 올린 내용은 저장되지 않아요.
            <br />
            다음에 처음부터 다시 만들어야 해요.
          </>
        }
      >
        <ModalActions>
          <ModalButton variant="secondary" onClick={() => router.push(cancelHref)}>
            그만두기
          </ModalButton>
          <ModalButton variant="accent" onClick={() => setConfirmCancel(false)}>
            계속 만들기
          </ModalButton>
        </ModalActions>
      </Modal>
    </DraftContext.Provider>
  );
}

// Figma 봇 화면 왼쪽 위: 로고 마크 + 화면 이름
export function WizardBrand({ title }: { title: string }) {
  return (
    <span className="absolute top-4 left-4 flex items-center gap-2 sm:left-8">
      <span className="flex size-[21px] items-center justify-center rounded-[5px] bg-app-text text-[11.2px] font-bold text-white">
        O
      </span>
      <span className="text-[16.8px] font-bold text-app-title">{title}</span>
    </span>
  );
}

// Figma 단계 화면 아래 버튼 + 안내 문구
export function WizardNext({
  label = "계속",
  disabled,
  hint,
  onClick,
  className,
}: {
  label?: string;
  disabled?: boolean;
  hint?: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3.5">
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "h-[47.5px] w-[216px] rounded-[11px] bg-app-btn text-[15px] font-semibold text-white disabled:bg-app-disabled disabled:text-app-disabled-text",
          className,
        )}
      >
        {label}
      </button>
      {hint && <p className="text-[13px] leading-[1.4] text-app-faint">{hint}</p>}
    </div>
  );
}

// 단계 제목 + 설명 (가운데 정렬)
export function WizardHeading({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("text-center", className)}>
      <h1 className="text-[38.5px] font-bold text-app-title">{title}</h1>
      {children && <p className="mt-[17px] text-[16.3px] leading-[1.63] text-app-body">{children}</p>}
    </div>
  );
}
