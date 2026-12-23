import Image from "next/image";
import { EXPIRED_LOGIN_URL } from "@/lib/session";

// 정지된 계정 안내. 다른 화면으로 가는 링크를 두면 다시 여기로 돌아오므로 로그인만 둔다
export function SuspendedView({ message }: { message: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-7 bg-canvas px-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-app-danger-soft">
        <Image unoptimized src="/icons/alert-circle.svg" alt="" width={27.75} height={27.75} />
      </span>
      <div className="flex max-w-[480px] flex-col items-center gap-3">
        <h1 className="text-[34px] leading-[1.3] font-bold tracking-[-0.68px] text-app-title">계정이 정지됐어요</h1>
        <p className="text-base leading-[1.6] whitespace-pre-line text-app-body wrap-anywhere">{message}</p>
      </div>
      {/* 쿠키가 남아 있어도 로그인 화면이 열리는 주소 */}
      <a
        href={EXPIRED_LOGIN_URL}
        className="flex h-[50px] items-center rounded-[10px] bg-app-btn px-[26px] text-[15px] font-semibold text-white"
      >
        다른 계정으로 로그인
      </a>
    </main>
  );
}
