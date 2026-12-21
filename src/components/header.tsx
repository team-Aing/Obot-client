import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";

// Figma 로그인 후 "Nav": 내 봇 · 설정 · 새 봇 만들기
// 로그인 후 첫 화면이 봇 목록이라 로고도 봇 목록으로 간다. 데이터 목록은 "내 데이터"로 들어간다
export function Header() {
  return (
    <SiteHeader href="/bots">
      <nav className="flex items-center gap-3 whitespace-nowrap sm:gap-8">
        <Link href="/bots" className="text-[15px] leading-[1.4] font-bold text-fg-nav">
          내 봇
        </Link>
        <Link href="/rags" className="text-[15px] leading-[1.4] font-medium text-fg-nav">
          내 데이터
        </Link>
        <Link href="/settings" className="text-[15px] leading-[1.4] font-medium text-fg-nav">
          설정
        </Link>
        <Link
          href="/bots/new/input"
          className="rounded-[8px] bg-inverse px-3 py-2 text-sm leading-[1.4] font-bold text-on-inverse sm:px-[18px] sm:py-[11px] sm:text-[15px]"
        >
          새 봇 만들기
        </Link>
      </nav>
    </SiteHeader>
  );
}
