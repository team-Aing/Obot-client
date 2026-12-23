// Next.js 16: middleware.ts → proxy.ts 로 이름 변경됨
// 비로그인 → /login, 로그인 상태로 /login → /bots. 메인(/)은 로그인한 뒤에도 연다
// /signup 은 GitHub 인증 직후 계정을 만드는 화면, /terms · /privacy 는 약관이라 로그인 여부와 관계없이 연다
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, SUSPENDED_LOGOUT_URL } from "@/lib/session";

const ALWAYS_OPEN = ["/", "/signup", "/terms", "/privacy", SUSPENDED_LOGOUT_URL];

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (ALWAYS_OPEN.includes(pathname)) return NextResponse.next();
  // 만료된 쿠키는 브라우저에 남아 있다: /bots 로 되돌려 보내면 다시 로그인할 수 없다
  if (pathname === "/login" && searchParams.has("expired")) return NextResponse.next();
  const isLoggedIn = request.cookies.has(SESSION_COOKIE);
  const isLogin = pathname === "/login";

  if (isLoggedIn && isLogin) {
    return NextResponse.redirect(new URL("/bots", request.url));
  }
  if (!isLoggedIn && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
