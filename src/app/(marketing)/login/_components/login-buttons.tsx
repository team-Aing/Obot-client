"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { getLoginUrl } from "@/lib/api/user";

const FOCUS_RING =
  "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function LoginButtons() {
  const [redirecting, setRedirecting] = useState(false);

  // GitHub에서 뒤로 가기로 돌아오면 브라우저가 이전 화면(스피너 상태)을 그대로 복원하므로 풀어 준다
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setRedirecting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return (
    <div className="flex flex-col gap-[18px]">
      <a
        href={getLoginUrl("github")}
        aria-busy={redirecting}
        onClick={(e) => {
          // 새 탭으로 여는 클릭(Cmd/Ctrl/Shift/휠)은 지금 탭이 이동하지 않는다
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          setRedirecting(true);
        }}
        className={`flex h-14 items-center justify-center gap-1.5 rounded-[10px] bg-inverse text-base font-bold text-on-inverse transition-colors hover:bg-inverse/85 ${FOCUS_RING}`}
      >
        {redirecting ? (
          <>
            <Image
              src="/icons/spinner.svg"
              alt=""
              width={18}
              height={18}
              unoptimized
              className="animate-spin"
            />
            GitHub로 이동하고 있어요…
          </>
        ) : (
          <>
            <Image
              src="/icons/github.svg"
              alt=""
              width={19}
              height={18.5313}
              unoptimized
              className="h-[18.53px] w-[19px]"
            />
            GitHub로 계속하기
          </>
        )}
      </a>
    </div>
  );
}
