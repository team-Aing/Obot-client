import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/api/user";

// Figma "관리자" 헤더 + 권한 체크
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await getMe();
  if (user.role !== "admin") notFound();

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-admin-bg leading-[1.2]">
      {/* 상단바도 본문과 같은 배경(admin-bg), 구분은 아래 선으로만 */}
      <header className="flex h-[58.86px] items-center justify-between border-b border-admin-nav-line px-4 sm:px-[31.5px]">
        <Link href="/admin" aria-label="OBot 관리자 홈" className="flex items-center">
          {/* Figma 관리자 헤더의 마크 자리(24.64px)에 오봇 가이드 큐브 마크, 관리자 화면은 다크 디자인이 없어 라이트만 */}
          <Image src="/brand/mark.svg" alt="" width={22.9} height={24.64} />
          <span className="ml-[11px] text-[19.16px] font-bold text-app-text">OBot</span>
          <span className="ml-2.5 flex h-[21.9px] items-center rounded-full bg-app-purple-soft px-2.5 text-[13px] text-app-purple">
            관리자
          </span>
        </Link>
        <span className="truncate text-[15.06px] text-app-muted">{user.name}</span>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
