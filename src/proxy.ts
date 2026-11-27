// Next.js 16: middleware.ts → proxy.ts 로 이름 변경됨
// 비로그인 → /login, 로그인 상태로 / 또는 /login → /rags
import { NextResponse, type NextRequest } from "next/server";

// TODO: 백엔드와 세션 쿠키 이름 맞추기
const SESSION_COOKIE = "obot_session";

const PUBLIC_PATHS = ["/", "/login"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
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
