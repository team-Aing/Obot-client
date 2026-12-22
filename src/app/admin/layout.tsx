import { BrandMark } from "@/components/logo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMe } from "@/lib/api/user";

// Figma "관리자" 헤더 + 권한 체크
// 로그인한 사용자를 서버에서 받으므로 Suspense 안에서 그린다 (cacheComponents: 밖에 두면 API 연결 시 빌드가 실패한다)
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-dvh flex-1 bg-admin-bg" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await getMe();
  if (user.role !== "admin") notFound();

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-admin-bg leading-[1.2]">
      {/* 상단바도 본문과 같은 배경(admin-bg), 구분은 아래 선으로만 */}
      <header className="flex h-[58.86px] items-center justify-between border-b border-admin-nav-line px-4 sm:px-[31.5px]">
        {/* 로고를 누르면 관리자 화면에서 나와 일반 화면(내 봇)으로 간다 */}
        <Link href="/bots" aria-label="OBot 홈" className="flex items-center">
          {/* Figma 관리자 헤더의 마크 자리(24.64px)에 오봇 가이드 큐브 마크 */}
          <BrandMark width={22.9} height={24.64} />
          <span className="ml-[11px] text-[19.16px] font-bold text-app-text">OBot</span>
          {/* 배지는 OBot 초록(설정 · 랜딩 배지와 같은 색) */}
          <span className="ml-2.5 flex h-[21.9px] items-center rounded-full bg-app-mint-soft px-2.5 text-[13px] text-app-accent">
            관리자
          </span>
        </Link>
        <span className="truncate text-[15.06px] text-app-muted">{user.name}</span>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
