"use client";

import { useSyncExternalStore } from "react";
import { timeAgo } from "@/lib/text";

// "3분 전" 같은 상대 시간. 지금 시각은 브라우저에서만 알 수 있어서 미리 렌더링할 때는 비워 둔다
export function TimeAgo({ date }: { date: string }) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return <time dateTime={date}>{mounted ? timeAgo(date) : ""}</time>;
}
