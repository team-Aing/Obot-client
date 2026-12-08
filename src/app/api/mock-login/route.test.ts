import { describe, expect, it } from "vitest";
import { SESSION_COOKIE } from "@/lib/session";
import { GET } from "./route";

describe("mock 로그인", () => {
  it("세션 쿠키를 만들고 나의 RAG로 보낸다", () => {
    const res = GET(new Request("http://localhost:3000/api/mock-login"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/rags");
    expect(res.headers.get("set-cookie")).toContain(`${SESSION_COOKIE}=`);
  });
});
