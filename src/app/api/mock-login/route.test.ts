import { describe, expect, it } from "vitest";
import { getLoginUrl } from "@/lib/api/user";
import { SESSION_COOKIE } from "@/lib/session";
import { GET } from "./route";

describe("mock 로그인", () => {
  it("API가 없을 때 로그인 버튼은 mock 로그인으로 간다", () => {
    expect(getLoginUrl("github")).toBe("/api/mock-login");
    expect(getLoginUrl("datagsm")).toBe("/api/mock-login");
  });

  it("세션 쿠키를 만들고 나의 RAG로 보낸다", () => {
    const res = GET(new Request("http://localhost:3000/api/mock-login"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/rags");
    expect(res.headers.get("set-cookie")).toContain(`${SESSION_COOKIE}=`);
  });
});
