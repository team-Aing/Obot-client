import { describe, expect, it } from "vitest";
import { mockBots } from "../mocks";
import { botPrPlan, deleteBot, generatePrompt, getBot, getBots, saveBot, sendBotPr } from "./bot";

describe("bot api (mock)", () => {
  // 목업 기본은 방금 가입한 사용자 (예시 봇은 NEXT_PUBLIC_MOCK_SCENARIO=sample)
  it("getBots · getBot 은 기본으로 봇이 없다", async () => {
    expect(await getBots()).toEqual([]);
    expect(await getBot("bot_1")).toBeNull();
  });

  it("generatePrompt 는 이름 · 문서 · 말투 · 언어를 넣어 프롬프트를 만든다", async () => {
    const prompt = await generatePrompt({
      name: "쇼핑 도우미",
      role: "쇼핑몰 상품 안내 봇이야",
      documentNames: ["상품 목록", "자주 묻는 질문"],
      tone: "friendly",
      language: "한국어",
    });
    expect(prompt).toContain('"쇼핑 도우미"');
    expect(prompt).toContain("상품 목록, 자주 묻는 질문");
    expect(prompt).toContain("친근한 말투로, 한국어로");
  });

  it("saveBot 은 새 봇이면 new, 있던 봇이면 edited 로 저장한다", async () => {
    const input = {
      name: "반품 도우미",
      ragId: "rag_1",
      documentIds: ["doc_1"],
      role: "반품 안내",
      tone: "polite" as const,
      language: "한국어",
      prompt: "너는 반품 도우미야.",
    };
    expect(await saveBot(input)).toMatchObject({ status: "new", slug: "banpum-doumi" });
    expect(await saveBot({ ...input, id: "bot_2" })).toMatchObject({ id: "bot_2", status: "edited", slug: "shipping" });
  });

  it("botPrPlan 은 브랜치와 바뀌는 파일을 알려 준다", () => {
    expect(botPrPlan(mockBots[0])).toEqual({ branch: "obot/bot-shopping", file: "obot_rag/bots/shopping.md" });
  });

  it("sendBotPr 은 새 PR 번호를, deleteBot 은 아무것도 돌려주지 않는다", async () => {
    expect(await sendBotPr("bot_1")).toEqual({ prNumber: 13 });
    expect(await deleteBot("bot_1")).toBeUndefined();
  });
});
