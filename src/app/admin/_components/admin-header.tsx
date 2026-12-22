import Link from "next/link";
import { BrandMark } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import type { User } from "@/lib/types";

// 상단바도 본문과 같은 배경(admin-bg), 구분은 아래 선으로만
export function AdminHeader({ user }: { user: User }) {
  return (
    <header className="flex h-[58.86px] items-center justify-between border-b border-admin-nav-line px-4 sm:px-[31.5px]">
      {/* 로고를 누르면 관리자 화면에서 나와 일반 화면(내 봇)으로 간다 */}
      <Link href="/bots" aria-label="OBot 홈" className="flex shrink-0 items-center">
        {/* Figma 관리자 헤더의 마크 자리(24.64px)에 오봇 가이드 큐브 마크 */}
        <BrandMark width={22.9} height={24.64} />
        <span className="ml-[11px] text-[19.16px] font-bold text-app-text">OBot</span>
        {/* 배지는 OBot 초록(설정 · 랜딩 배지와 같은 색) */}
        <span className="ml-2.5 flex h-[21.9px] items-center rounded-full bg-app-mint-soft px-2.5 text-[13px] text-app-accent">
          관리자
        </span>
      </Link>
      <div className="ml-3 flex min-w-0 items-center gap-2.5">
        <span className="truncate text-[15.06px] text-app-muted">{user.name}</span>
        <Avatar name={user.name} url={user.avatarUrl} className="size-8 text-sm" />
      </div>
    </header>
  );
}
