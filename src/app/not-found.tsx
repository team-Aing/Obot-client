import type { Metadata } from "next";
import { ErrorView } from "@/components/error-view";

export const metadata: Metadata = { title: "페이지를 찾을 수 없어요" };

// 없는 주소 · 지워진 봇이나 데이터 (notFound()) 일 때
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-canvas">
      <ErrorView title="페이지를 찾을 수 없어요">
        주소가 바뀌었거나 지워진 페이지예요.
        <br />
        처음 화면에서 다시 찾아 주세요.
      </ErrorView>
    </div>
  );
}
