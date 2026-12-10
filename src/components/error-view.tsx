import Image from "next/image";
import Link from "next/link";

// 공통 오류 화면 (없는 주소 · 화면을 그리다 생긴 문제). Next 기본 화면(영어) 대신 쓴다
export function ErrorView({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-7 px-4 py-24 text-center leading-[1.2]">
      <span className="flex size-16 items-center justify-center rounded-full bg-app-danger-soft">
        <Image unoptimized src="/icons/alert-circle.svg" alt="" width={27.75} height={27.75} />
      </span>
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-[34px] leading-[1.3] font-bold tracking-[-0.68px] text-app-title">{title}</h1>
        <p className="text-base leading-[1.6] text-app-body">{children}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">
        {action}
        <Link
          href="/"
          className="flex h-[50px] items-center rounded-[10px] bg-app-soft px-[26px] text-[15px] leading-[1.4] font-semibold text-app-title"
        >
          처음으로
        </Link>
      </div>
    </div>
  );
}

export function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[50px] items-center gap-2 rounded-[10px] bg-app-btn px-[26px] text-[15px] leading-[1.4] font-semibold text-white"
    >
      <Image unoptimized src="/icons/refresh-white.svg" alt="" width={13.33} height={13.33} />
      다시 시도
    </button>
  );
}
