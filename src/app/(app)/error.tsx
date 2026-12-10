"use client";

import { useEffect } from "react";
import { ErrorView, RetryButton } from "@/components/error-view";

// 헤더 있는 화면에서 생긴 문제: 헤더는 그대로 두고 본문만 오류 화면으로 바꾼다
export default function AppSectionError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorView title="문제가 생겼어요" action={<RetryButton onClick={retry} />}>
      잠시 뒤 다시 시도해 주세요.
      <br />
      계속 안 되면 처음 화면으로 돌아가 주세요.
    </ErrorView>
  );
}
