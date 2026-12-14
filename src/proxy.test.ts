import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { SESSION_COOKIE } from "@/lib/session";
import { proxy } from "./proxy";

function request(path: string, loggedIn: boolean) {
  const req = new NextRequest(`http://localhost:3000${path}`);
  if (loggedIn) req.cookies.set(SESSION_COOKIE, "mock");
  return req;
}

describe("proxy", () => {
  // 봇을 먼저 만든다: 로그인 후 첫 화면은 봇 목록
  it("로그인한 채로 메인이나 로그인 화면에 오면 봇 목록으로 보낸다", () => {
    for (const path of ["/", "/login"]) {
      expect(proxy(request(path, true)).headers.get("location")).toBe("http://localhost:3000/bots");
    }
  });

  it("로그인하지 않고 봇 화면에 오면 로그인 화면으로 보낸다", () => {
    expect(proxy(request("/bots", false)).headers.get("location")).toBe("http://localhost:3000/login");
  });

  // 만료된 쿠키는 브라우저에 남아 있다: 되돌려 보내면 다시 로그인할 수 없다
  it("로그인이 만료돼서 왔으면 쿠키가 남아 있어도 로그인 화면을 연다", () => {
    expect(proxy(request("/login?expired=1", true)).headers.get("location")).toBeNull();
  });
});
