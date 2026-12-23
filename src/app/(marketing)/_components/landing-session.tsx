import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { Header } from "@/components/header";
import { SiteHeader } from "@/components/layout/site-header";
import { getLoginUrl } from "@/lib/api/user";
import { SESSION_COOKIE } from "@/lib/session";

// 메인 화면에서 로그인 여부에 따라 달라지는 부분. 쿠키를 읽으므로 Suspense 안에서 그린다 (cacheComponents).
// 쿠키가 있는지만 본다: 만료된 쿠키면 메뉴를 눌렀을 때 로그인 화면이 열린다
const isLoggedIn = async () => (await cookies()).has(SESSION_COOKIE);

export async function LandingHeader() {
  if (await isLoggedIn()) return <Header landing />;
  return (
    <SiteHeader>
      <nav className="flex items-center gap-8">
        <a href="#features" className="text-[15px] leading-[1.4] font-medium text-fg-nav">
          기능
        </a>
        <Link
          href="/login"
          className="rounded-[8px] bg-inverse px-[18px] py-[11px] text-[15px] leading-[1.4] font-bold text-on-inverse transition-colors hover:bg-inverse/85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          시작하기
        </Link>
      </nav>
    </SiteHeader>
  );
}

/** 로그인 전: GitHub 로그인 · 로그인 후: 새 봇 만들기 */
export async function StartButton(props: { icon: string; className: string }) {
  if (!(await isLoggedIn())) return <LoginStartButton {...props} />;
  return (
    <Link href="/bots/new/input" className={props.className}>
      새 봇 만들기
    </Link>
  );
}

export function LoginStartButton({ icon, className }: { icon: string; className: string }) {
  return (
    <a href={getLoginUrl("github")} className={className}>
      <Image src={icon} alt="" width={18} height={18} unoptimized />
      GitHub로 시작하기
    </a>
  );
}
