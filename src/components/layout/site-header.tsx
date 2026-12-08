import Link from "next/link";
import { Logo } from "@/components/logo";

// Figma "Nav": 높이 80, 좌우 120, 오른쪽 액션은 화면마다 다르게 넣는다
export function SiteHeader({
  href = "/",
  children,
}: {
  href?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b border-nav-line">
      <div className="mx-auto flex h-[79px] max-w-[1440px] items-center justify-between px-4 sm:px-10 lg:px-[120px]">
        <Link href={href} aria-label="OBot 홈">
          {/* 랜딩·로그인·로그인 후 화면 모두 다크 디자인이 없어 배경이 늘 밝다 → 항상 라이트 로고 */}
          <Logo tone="light" />
        </Link>
        {children}
      </div>
    </header>
  );
}
