"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { completeSignup } from "@/lib/api/user";

const STEPS = ["GitHub 인증", "프로필 정보 가져오기", "OBot 계정 만들기"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// 인증은 이미 끝난 상태로 시작한다. 계정을 만드는 요청이 끝나면 새 사용자는 /welcome, 아니면 /rags 로 보낸다
export function SignupProgress() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const signup = completeSignup();
        await sleep(900);
        if (cancelled) return;
        setStep(2);
        const [{ isNewUser }] = await Promise.all([signup, sleep(900)]);
        if (cancelled) return;
        setStep(3);
        await sleep(400);
        if (!cancelled) router.replace(isNewUser ? "/welcome" : "/bots");
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div>
      <ol className="overflow-hidden rounded-[12px] border border-card-line bg-app-surface py-1">
        {STEPS.map((label, i) => {
          const state = i < step ? "done" : i === step ? "doing" : "todo";
          return (
            <li key={label} className="flex items-center gap-2.5 border-b border-onboard-line px-4 py-[13px] last:border-b-0">
              {state === "done" && <Image unoptimized src="/icons/check-circle-done.svg" alt="" width={20} height={20} />}
              {state === "doing" && (
                <span className="flex size-5 items-center justify-center">
                  <Image unoptimized src="/icons/spinner-sm.svg" alt="" width={18} height={18} className="animate-spin" />
                </span>
              )}
              {state === "todo" && <Image unoptimized src="/icons/circle-todo.svg" alt="" width={20} height={20} />}
              <span className={cn("flex-1 text-[15px] font-medium", state === "todo" ? "text-app-disabled-text" : "text-ink")}>
                {label}
              </span>
              <span
                className={cn(
                  "shrink-0 text-[13px]",
                  state === "done" && "font-semibold text-onboard-done",
                  state === "doing" && "text-app-muted",
                  state === "todo" && "text-app-disabled-text",
                )}
              >
                {state === "done" ? "완료" : state === "doing" ? "진행 중" : "대기"}
              </span>
            </li>
          );
        })}
      </ol>
      {error && (
        <p role="alert" className="mt-3 text-center text-[13px] text-app-danger">
          계정을 만들지 못했어요.{" "}
          <a href="/login" className="underline">
            다시 로그인하기
          </a>
        </p>
      )}
    </div>
  );
}
