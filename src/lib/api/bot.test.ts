import { describe, expect, it, vi } from "vitest";
import { mockBots } from "../mocks";
import type { Bot } from "../types";
import { BranchExistsError } from "./rag";
import { type CreateBotInput, type CreatedBot, botPrPlan, createBot, deleteBot, generatePrompt, getBot, getBots, saveBot, sendBotPr } from "./bot";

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
      ragId: "rag_1",
      documentIds: [],
      documentNames: ["상품 목록", "자주 묻는 질문"],
      tone: "friendly",
      language: "한국어",
    });
    expect(prompt).toContain('"쇼핑 도우미"');
    expect(prompt).toContain("상품 목록, 자주 묻는 질문");
    expect(prompt).toContain("친근한 말투로, 한국어로");
  });

  it("generatePrompt 는 문서를 아직 안 넣었어도 프롬프트를 만든다 (봇을 먼저 만든다)", async () => {
    const prompt = await generatePrompt({
      name: "쇼핑 도우미",
      role: "쇼핑몰 상품 안내 봇이야",
      ragId: "rag_1",
      documentIds: [],
      documentNames: [],
      tone: "polite",
      language: "한국어",
    });
    expect(prompt).toContain("연결한 문서에 있는 내용으로만 답하고");
    expect(prompt).not.toContain("()");
  });

  const newBot = {
    ragId: "rag_1",
    documentIds: ["doc_1"],
    name: "쇼핑 도우미",
    role: "쇼핑몰 상품 안내 봇이야",
    tone: "friendly" as const,
    language: "한국어",
    prompt: "너는 쇼핑 도우미야.",
    target: { repo: "acme/shop-api", baseBranch: "main", headBranch: "obot/shopping-doumi", autoRouter: true },
  };

  async function create(input: CreateBotInput = newBot, onSaved?: (bot: Bot) => void) {
    vi.useFakeTimers();
    const result = createBot(input, { onSaved }).catch((e: unknown) => e);
    await vi.runAllTimersAsync();
    vi.useRealTimers();
    return result;
  }

  it("createBot 은 봇을 저장하고 그 봇이 쓸 RAG 의 PR 을 연다", async () => {
    const saved: Bot[] = [];
    const { bot, pr } = (await create(newBot, (b) => saved.push(b))) as CreatedBot;
    expect(saved[0]).toMatchObject({ name: "쇼핑 도우미", ragId: "rag_1", documentIds: ["doc_1"], status: "draft" });
    expect(bot).toMatchObject({ id: saved[0].id, status: "pr_open", prNumber: pr.number });
    expect(pr.files.map((f) => f.path)).toContain(`obot_rag/bots/${bot.slug}.md`);
  });

  it("createBot 은 브랜치가 이미 있으면 BranchExistsError, 봇은 이미 저장해 둔다", async () => {
    const saved: Bot[] = [];
    const error = await create({ ...newBot, target: { ...newBot.target, repo: "acme/Flooding-AI-V2", headBranch: "obot/sangpum-annae" } }, (b) =>
      saved.push(b),
    );
    expect(error).toBeInstanceOf(BranchExistsError);
    expect(saved).toHaveLength(1);
  });

  it("createBot 은 앞서 저장한 봇이 있으면 그 봇을 고친다", async () => {
    const { bot } = (await create({ ...newBot, savedBotId: "bot_77" })) as CreatedBot;
    expect(bot.id).toBe("bot_77");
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
    expect(await saveBot(input)).toMatchObject({ status: "draft", slug: "banpum-doumi" });
    expect(await saveBot({ ...input, id: "bot_2" })).toMatchObject({ id: "bot_2", status: "modified", slug: "shipping" });
  });

  it("botPrPlan 은 브랜치와 바뀌는 파일을 알려 준다", () => {
    expect(botPrPlan(mockBots[0])).toEqual({ branch: "obot/bot-shopping", file: "obot_rag/bots/shopping.md" });
  });

  it("sendBotPr 은 새 PR 번호를, deleteBot 은 아무것도 돌려주지 않는다", async () => {
    expect(await sendBotPr("bot_1")).toEqual({ prNumber: 13 });
    expect(await deleteBot("bot_1", false)).toBeUndefined();
  });
});
