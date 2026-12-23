import { expect, it } from "vitest";
import { POST } from "./route";

it("세션 쿠키를 지우고 로그인 화면으로 보낸다", () => {
  const res = POST();
  expect(res.status).toBe(303);
  expect(res.headers.get("location")).toBe("/login");
  expect(res.headers.get("set-cookie")).toMatch(/^obot_session=;.*Path=\/;.*Max-Age=0/i);
});
