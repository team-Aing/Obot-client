"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, Fragment, useCallback, useContext, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { josa } from "@/lib/text";
import { createDraftStore } from "./wizard-store";

// Figma 단계 화면 틀: 왼쪽 위 뒤로(이전 단계 이름) · 오른쪽 위 취소 · "n / N" + 진행 막대
// 입력값은 storageKey 가 있으면 sessionStorage 에도 남아서 새로고침해도 이어서 한다 (wizard-store.ts)

export interface WizardStep {
  href: string;
  label: string;
}

type DraftPatch<T> = Partial<T> | ((prev: T) => Partial<T>);

type DraftContextValue<T> = {
  draft: T;
  setDraft: (patch: DraftPatch<T>) => void;
  /** 지금 값: 기다리는 요청이 끝난 뒤 최신 값을 읽을 때 (draft 는 그린 순간의 값) */
  getDraft: () => T;
  /** 다 만들었을 때 부른다: 저장본을 지우고, 봇 만들기를 떠나면 다음엔 처음부터 시작한다 */
  finishDraft: () => void;
  /** 다 만든 뒤 잠깐 다른 화면을 보러 갈 때 부른다: 이 화면으로 돌아오면 그대로 이어서 보여 준다 */
  keepOnLeave: () => void;
};

const subscribeNothing = () => () => {};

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
  /** 있으면 입력값을 이 이름으로 sessionStorage 에 저장해 두고, 새로고침하면 되살린다 */
  storageKey?: string;
  /** 저장본을 되살릴 때 고칠 것 (예: 새로고침으로 멈춘 "읽는 중" 상태) */
  restoreDraft?: (saved: T) => T;
  /** true 면 아래에 "다음" 버튼을 붙인다. false 면 각 단계 페이지가 직접 버튼을 그린다 */
  autoNext?: boolean;
  /** "bot": 봇 만들기 틀 (거의 검은 회색 뒤로/취소, 굵은 진행 막대). 왼쪽 위 로고·제목은 두지 않는다 */
  variant?: "default" | "bot";
  /** "그만두기"를 눌렀을 때 서버에 만들어 둔 것을 지울 일 (예: 만들던 RAG) */
  onQuit?: (draft: T) => void;
  children: React.ReactNode;
}

export function Wizard<T extends object>({
  title,
  steps,
  cancelHref,
  initialDraft,
  storageKey,
  restoreDraft,
  autoNext = true,
  variant = "default",
  onQuit,
  children,
}: WizardProps<T>) {
  const pathname = usePathname();
  const router = useRouter();
  const [store] = useState(() => createDraftStore(initialDraft, storageKey, restoreDraft));
  const draft = useSyncExternalStore(store.subscribe, store.get, store.getInitial);
  // 서버 화면 · 하이드레이션 때는 저장본을 아직 못 읽는다. 그때 단계 화면을 그리면 빈 값으로 일을 시작해
  // (예: 다듬기 단계가 빈 이름으로 프롬프트를 새로 만들어 덮어씀) 저장한 값을 읽은 뒤에 그린다
  const hydrated = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const showStep = !storageKey || hydrated;
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [run, setRun] = useState(0); // 몇 번째 봇인지: 단계 화면이 들고 있던 상태까지 새로 시작하게 하는 key

  // Next 16 은 나간 화면을 숨겨 둔다(Activity). 숨겨질 때 확인 창을 닫아 두어야
  // 다시 들어왔을 때 "그만둘까요?" 창이 떠 있지 않다 (Next 문서 guides/preserving-ui-state).
  // 그만두거나 다 만든 뒤 떠날 때는 입력값을 비워서 다음 봇은 처음부터 만든다
  const keptPath = useRef<string | null>(null); // keepOnLeave 를 부른 화면: 여기로 돌아올 때만 그대로 둔다
  const startOver = useCallback(() => {
    store.reset();
    setRun((n) => n + 1); // 숨겨 둔 단계 화면에 지난 봇의 상태(PR 완료 화면 · 받은 키 등)가 남지 않게
  }, [store]);
  useLayoutEffect(
    () => () => {
      setConfirmCancel(false);
      if (store.finished() && !keptPath.current) startOver();
    },
    [store, startOver],
  );
  // 남겨 둔 화면으로 돌아왔으면 그대로 보여 주고, 다른 단계로 들어왔으면(새 봇 만들기) 처음부터 시작한다
  useLayoutEffect(() => {
    if (!keptPath.current || !steps.some((s) => pathname.startsWith(s.href))) return;
    if (keptPath.current !== pathname) startOver();
    keptPath.current = null;
  }, [pathname, steps, startOver]);

  function quit() {
    setConfirmCancel(false);
    onQuit?.(store.get());
    // 입력한 내용은 저장하지 않는다고 안내했으니 저장본을 지운다. 메모리 값은 화면이 숨겨질 때 비운다:
    // 보이는 동안 비우면 그 단계가 빈 값으로 다시 일을 시작한다 (다듬기 단계가 빈 프롬프트를 만듦)
    store.finish();
    router.push(cancelHref);
  }
  const setDraft = useCallback(
    (patch: DraftPatch<T>) => {
      const prev = store.get();
      store.set({ ...prev, ...(typeof patch === "function" ? patch(prev) : patch) });
    },
    [store],
  );

  const keepOnLeave = useCallback(() => {
    keptPath.current = pathname;
  }, [pathname]);

  const index = Math.max(
    0,
    steps.findIndex((s) => pathname.startsWith(s.href)),
  );
  const prev = steps[index - 1];
  const next = steps[index + 1];
  const bot = variant === "bot";

  return (
    <DraftContext.Provider value={{ draft, setDraft, getDraft: store.get, finishDraft: store.finish, keepOnLeave } as DraftContextValue<unknown>}>
      {/* 배경은 헤더 있는 화면과 같은 bg-canvas: 봇 만들기 6단계가 한 화면처럼 이어진다 */}
      <div className="relative min-h-dvh flex-1 bg-canvas pb-20 leading-[1.2]">
        {prev ? (
          <Link
            href={prev.href}
            className={cn(
              "absolute left-4 flex items-center",
              bot
                ? "top-[19px] gap-[7px] text-[15.55px] text-app-title sm:left-8"
                : "top-[44px] gap-2.5 text-[15.77px] text-app-back sm:left-[54px]",
            )}
          >
            {bot ? (
              <Image unoptimized src="/icons/chevron-left-dark.svg" alt="" width={9.18} height={17.54} />
            ) : (
              <Image unoptimized src="/icons/chevron-left.svg" alt="" width={8} height={14} />
            )}
            {prev.label}
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => setConfirmCancel(true)}
          className={cn(
            "absolute right-4",
            bot ? "top-[19px] text-[15px] text-app-title sm:right-8" : "top-[44px] text-[15.42px] text-app-back sm:right-[54px]",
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
                  (bot ? i <= index : i === index) ? "bg-app-btn dark:bg-app-check-ink" : "bg-app-disabled",
                )}
              />
            ))}
          </ol>
        </div>

        <main className="mx-auto w-full px-4">{showStep ? <Fragment key={run}>{children}</Fragment> : null}</main>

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
          <ModalButton variant="secondary" onClick={quit}>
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
