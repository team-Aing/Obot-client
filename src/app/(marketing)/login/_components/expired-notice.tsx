"use client";

import { useSearchParams } from "next/navigation";

// /login?expired=1 (로그인 만료로 보낸 경우): 왜 다시 로그인해야 하는지 알린다
export function ExpiredNotice() {
  if (!useSearchParams().has("expired")) return null;
  return (
    <p role="status" className="mt-6 rounded-[10px] bg-note px-4 py-3 text-center text-[13.5px] text-body">
      로그인이 만료됐어요. 다시 로그인해 주세요.
    </p>
  );
}
