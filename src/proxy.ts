// Next.js 16: middleware.ts → proxy.ts 로 이름 변경됨
// 비로그인 → /login, 로그인 상태로 / 또는 /login → /rags
// /signup 은 GitHub 인증 직후 계정을 만드는 화면이라 로그인 여부와 관계없이 연다
import { NextResponse, type NextRequest } from "next/server";

// TODO: 백엔드와 세션 쿠키 이름 맞추기
const SESSION_COOKIE = "obot_session";

const PUBLIC_PATHS = ["/", "/login"];
const ALWAYS_OPEN = ["/signup"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (ALWAYS_OPEN.includes(pathname)) return NextResponse.next();
  const isLoggedIn = request.cookies.has(SESSION_COOKIE);
  const isPublic = PUBLIC_PATHS.includes(pathname);

  if (isLoggedIn && isPublic) {
    return NextResponse.redirect(new URL("/rags", request.url));
  }
  if (!isLoggedIn && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
