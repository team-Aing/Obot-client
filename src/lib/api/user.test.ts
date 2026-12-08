import { afterEach, describe, expect, it } from "vitest";
import { completeSignup, getLoginUrl } from "./user";

describe("user api (mock)", () => {
  afterEach(() => {
    document.cookie = "obot_session=; path=/; max-age=0";
  });

  it("GitHub 로그인은 계정 만드는 화면(/signup)으로 돌아온다", () => {
    expect(getLoginUrl("github")).toBe("/signup");
  });

  it("completeSignup 은 세션 쿠키를 만들고 새 사용자라고 알려 준다", async () => {
    expect(await completeSignup()).toEqual({ isNewUser: true });
    expect(document.cookie).toContain("obot_session=");
  });
});
