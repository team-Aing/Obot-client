"use client";

import Image from "next/image";
import { useEffect } from "react";

// Figma "Toast": 화면 위 가운데 · 초록 체크 · 링크(선택)
// tone="error": 요청이 실패했을 때. 초록 체크 대신 빨간 느낌표, 화면 읽기 프로그램에는 경고로 읽힌다
export function Toast({
  message,
  action,
  onClose,
  duration = 4000,
  tone = "success",
}: {
  message: string | null;
  action?: { label: string; href?: string; onClick?: () => void };
  onClose: () => void;
  duration?: number;
  tone?: "success" | "error";
}) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="fixed top-6 left-1/2 z-50 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2.5 rounded-[12px] bg-app-btn py-3.5 pr-5 pl-4 drop-shadow-[0px_10px_15px_rgba(0,0,0,0.18)]"
    >
      {tone === "error" ? (
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-app-danger-btn text-[13px] leading-none font-bold text-white">
          !
        </span>
      ) : (
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-app-green">
          <Image unoptimized src="/icons/check-white.svg" alt="" width={10.29} height={7.58} />
        </span>
      )}
      <p className="text-[15px] leading-[1.4] font-medium text-white">{message}</p>
      {action?.href && (
        <a
          href={action.href}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 text-[15px] leading-[1.4] font-semibold text-app-toast-link"
        >
          {action.label}
        </a>
      )}
      {action && !action.href && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0 text-[15px] leading-[1.4] font-semibold text-app-toast-link"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
