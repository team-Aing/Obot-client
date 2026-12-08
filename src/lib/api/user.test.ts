import { afterEach, describe, expect, it } from "vitest";
import { mockNewUserSettings, mockSettings } from "../mocks";
import { completeSignup, deleteAccount, getLoginUrl, getSettings, reissueEmbedToken, updateBotDefaults } from "./user";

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

  // 목업 기본은 방금 가입한 사용자 (예시 데이터는 NEXT_PUBLIC_MOCK_SCENARIO=sample)
  it("getSettings 는 기본으로 방금 가입한 사용자의 설정을 돌려준다", async () => {
    expect(await getSettings()).toEqual(mockNewUserSettings);
  });

  it("updateBotDefaults 는 바꾼 값만 덮어쓴다", async () => {
    expect(await updateBotDefaults({ llm: "Ollama" })).toEqual({ ...mockSettings.defaults, llm: "Ollama" });
  });

  it("reissueEmbedToken 은 새 토큰 전체와 가린 값을 돌려준다", async () => {
    const { token, masked } = await reissueEmbedToken("acme/Flooding-AI-V2");
    expect(token).toMatch(/^obot_[0-9a-f]{16}$/);
    expect(masked).toBe(`obot_••••••••${token.slice(-4)}`);
  });

  it("deleteAccount 는 아무것도 돌려주지 않는다", async () => {
    expect(await deleteAccount()).toBeUndefined();
  });
});
