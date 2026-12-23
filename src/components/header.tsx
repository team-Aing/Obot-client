import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { getMe } from "@/lib/api/user";
import { isSuspendedRedirect } from "@/lib/session";

// 관리자(서버 ADMIN_GITHUB_LOGINS)에게만 보이는 /admin 입구. 피그마에 없어 "설정"과 같은 글자 링크로 둔다
// 내 정보는 요청마다 달라서 Suspense 안에서 받는다 (cacheComponents). 못 받으면 링크만 숨긴다
// stay: 메인 화면은 세션이 만료됐어도 로그인으로 보내지 않는다. 정지된 계정은 로그인하면 메인으로 오므로 안내로 보낸다
export async function AdminNavLink({ stay }: { stay?: boolean }) {
  const me = await getMe().catch((e) => {
    if (!stay || isSuspendedRedirect(e)) unstable_rethrow(e); // 세션 만료 redirect 같은 Next 내부 동작은 그대로 보낸다
    return null;
  });
  if (me?.role !== "admin") return null;
  return (
    <Link href="/admin" className="text-[15px] leading-[1.4] font-medium text-fg-nav">
      관리자
    </Link>
  );
}

// Figma 로그인 후 "Nav": 내 봇 · 설정 · 새 봇 만들기 (+ 관리자에게만 "관리자")
// 로고는 메인 화면으로 간다. landing: 메인 화면에서 쓸 때 (맨 앞에 "기능"을 더한다)
export function Header({ landing }: { landing?: boolean }) {
  return (
    <SiteHeader compactLogo>
      <nav className="flex items-center gap-3 whitespace-nowrap sm:gap-8">
        {landing && (
          <a href="#features" className="hidden text-[15px] leading-[1.4] font-medium text-fg-nav sm:inline">
            기능
          </a>
        )}
        <Link href="/bots" className="text-[15px] leading-[1.4] font-bold text-fg-nav">
          내 봇
        </Link>
        <Link href="/rags" className="text-[15px] leading-[1.4] font-medium text-fg-nav">
          내 데이터
        </Link>
        <Link href="/settings" className="text-[15px] leading-[1.4] font-medium text-fg-nav">
          설정
        </Link>
        <Suspense fallback={null}>
          <AdminNavLink stay={landing} />
        </Suspense>
        <Link
          href="/bots/new/input"
          className="rounded-[8px] bg-inverse px-3 py-2 text-sm leading-[1.4] font-bold text-on-inverse sm:px-[18px] sm:py-[11px] sm:text-[15px]"
        >
          새 봇<span className="hidden min-[360px]:inline"> 만들기</span>
        </Link>
      </nav>
    </SiteHeader>
  );
}
