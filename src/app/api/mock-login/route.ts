// API 미연결(mock) 때만 쓰는 바로 로그인: 세션 쿠키를 만들고 /bots 로 보낸다
// (로그인 버튼은 피그마 흐름대로 /signup 을 거친다. 이 주소는 가입 과정을 건너뛰고 볼 때 쓴다)
// API가 연결되면 로그인 버튼이 백엔드 OAuth로 가므로 여기는 404
import { NextResponse } from "next/server";
import { USE_MOCK } from "@/lib/api/client";
import { SESSION_COOKIE } from "@/lib/session";

export function GET(request: Request) {
  if (!USE_MOCK) return new NextResponse(null, { status: 404 });
  const res = NextResponse.redirect(new URL("/bots", request.url));
  res.cookies.set(SESSION_COOKIE, "mock", { path: "/", httpOnly: true, sameSite: "lax" });
  return res;
}

// mock 로그아웃: httpOnly 세션 쿠키라 서버에서 지운다
export function DELETE() {
  if (!USE_MOCK) return new NextResponse(null, { status: 404 });
  const res = new NextResponse(null, { status: 204 });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
