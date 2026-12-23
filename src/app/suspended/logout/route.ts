// 정지 안내의 로그아웃: httpOnly 세션 쿠키라 서버에서 지운다
// 프록시 뒤에서는 request.url 이 내부 주소라 Location 은 상대 주소로 준다
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

export function POST() {
  const res = new NextResponse(null, { status: 303, headers: { Location: "/login" } });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax" });
  return res;
}
