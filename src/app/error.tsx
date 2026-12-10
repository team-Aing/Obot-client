"use client";

import { useEffect } from "react";
import { ErrorView, RetryButton } from "@/components/error-view";

// 화면을 그리다 문제가 생겼을 때 (백엔드가 응답하지 않는 경우 등). 오류 내용은 사용자에게 보여 주지 않는다
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-canvas">
      <ErrorView title="문제가 생겼어요" action={<RetryButton onClick={retry} />}>
        잠시 뒤 다시 시도해 주세요.
        <br />
        계속 안 되면 처음 화면으로 돌아가 주세요.
      </ErrorView>
    </div>
  );
}
