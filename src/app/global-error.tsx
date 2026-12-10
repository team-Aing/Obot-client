"use client";

import { useEffect } from "react";
import { ErrorView, RetryButton } from "@/components/error-view";
import "./globals.css";

// 맨 바깥 레이아웃까지 실패했을 때. 레이아웃을 대신하므로 html · body 를 직접 그린다
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ko">
      <body className="flex min-h-dvh flex-col bg-canvas antialiased">
        <title>문제가 생겼어요 | OBot</title>
        <ErrorView title="문제가 생겼어요" action={<RetryButton onClick={retry} />}>
          잠시 뒤 다시 시도해 주세요.
        </ErrorView>
      </body>
    </html>
  );
}
