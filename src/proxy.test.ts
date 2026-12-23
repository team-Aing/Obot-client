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
  it("메인 화면은 로그인 여부와 상관없이 연다", () => {
    for (const loggedIn of [true, false]) {
      expect(proxy(request("/", loggedIn)).headers.get("location")).toBeNull();
    }
  });

  // 메인으로 보내면 만료된 쿠키를 가진 사람이 다시 로그인할 길이 없다: 봇 목록이 만료를 알아채고 로그인을 연다
  it("로그인한 채로 로그인 화면에 오면 봇 목록으로 보낸다", () => {
    expect(proxy(request("/login", true)).headers.get("location")).toBe("http://localhost:3000/bots");
  });

  it("로그인하지 않고 봇 화면에 오면 로그인 화면으로 보낸다", () => {
    expect(proxy(request("/bots", false)).headers.get("location")).toBe("http://localhost:3000/login");
  });

  // 만료된 쿠키는 브라우저에 남아 있다: 되돌려 보내면 다시 로그인할 수 없다
  it("로그인이 만료돼서 왔으면 쿠키가 남아 있어도 로그인 화면을 연다", () => {
    expect(proxy(request("/login?expired=1", true)).headers.get("location")).toBeNull();
  });

  // 약관은 로그인 전(로그인 화면 링크)에도, 로그인 후에도 읽을 수 있어야 한다
  it("약관 · 개인정보 처리방침은 로그인 여부와 상관없이 연다", () => {
    for (const path of ["/terms", "/privacy"]) {
      for (const loggedIn of [true, false]) {
        expect(proxy(request(path, loggedIn)).headers.get("location")).toBeNull();
      }
    }
  });

  // 이미 로그아웃됐는데 버튼을 한 번 더 누르면 POST 가 로그인 화면으로 넘어가 깨진다
  it("정지 안내의 로그아웃은 쿠키가 없어도 연다", () => {
    expect(proxy(request("/suspended/logout", false)).headers.get("location")).toBeNull();
  });
});
