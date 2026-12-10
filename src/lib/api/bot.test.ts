import { afterEach, describe, expect, it, vi } from "vitest";
import { mockBots } from "../mocks";
import { BranchExistsError } from "./rag";
import { botPrPlan, createBot, deleteBot, generatePrompt, getBot, getBots, saveBot, sendBotPr } from "./bot";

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

  it("generatePrompt 는 문서를 아직 안 넣었어도 프롬프트를 만든다 (봇을 먼저 만든다)", async () => {
    const prompt = await generatePrompt({
      name: "쇼핑 도우미",
      role: "쇼핑몰 상품 안내 봇이야",
      documentNames: [],
      tone: "polite",
      language: "한국어",
    });
    expect(prompt).toContain("연결한 문서에 있는 내용으로만 답하고");
    expect(prompt).not.toContain("()");
  });

  const newBot = {
    name: "쇼핑 도우미",
    role: "쇼핑몰 상품 안내 봇이야",
    tone: "friendly" as const,
    language: "한국어",
    prompt: "너는 쇼핑 도우미야.",
    rag: {
      name: "상품 안내",
      embedding: "obot" as const,
      documents: [{ name: "상품 목록", fileName: "products.csv", recordCount: 128 }],
      repo: "acme/shop-api",
      baseBranch: "main",
      newBranch: "obot/shopping-doumi",
      autoRouter: true,
    },
  };

  it("createBot 은 봇과 그 봇이 쓸 데이터를 PR 하나로 만든다", async () => {
    const { bot, rag, pr } = await createBot(newBot);
    expect(bot).toMatchObject({ name: "쇼핑 도우미", ragId: rag.id, status: "pr_open", prNumber: pr.number });
    expect(bot.documentIds).toEqual(rag.documents.map((d) => d.id));
    expect(rag).toMatchObject({ name: "상품 안내", repo: "acme/shop-api" });
    expect(pr.files.map((f) => f.path)).toContain(`obot_rag/bots/${bot.slug}.md`);
  });

  it("createBot 은 브랜치가 이미 있으면 BranchExistsError", async () => {
    await expect(createBot({ ...newBot, rag: { ...newBot.rag, repo: "acme/Flooding-AI-V2", newBranch: "obot/sangpum-annae" } })).rejects.toBeInstanceOf(
      BranchExistsError,
    );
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
    expect(await sendBotPr({ id: "bot_1", ragId: "rag_1" })).toEqual({ prNumber: 13 });
    expect(await deleteBot("bot_1")).toBeUndefined();
  });
});

// 409 는 진행 중 PR · 이름 중복 · 브랜치 있음 등 여러 경우다: code 가 BRANCH_EXISTS 일 때만 "브랜치가 이미 있어요"
describe("createBot 실제 API 409", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function createWith(code: string) {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test/api/v1");
    vi.resetModules();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: { code, message: "충돌" } }), { status: 409 })),
    );
    const { createBot } = await import("./bot");
    const { BranchExistsError } = await import("./rag");
    const error = await createBot({
      name: "a",
      role: "b",
      tone: "friendly",
      language: "한국어",
      prompt: "p",
      rag: { name: "r", embedding: "obot", documents: [], repo: "acme/x", baseBranch: "main", newBranch: "obot/a", autoRouter: true },
    }).catch((e: unknown) => e);
    return { error, BranchExistsError };
  }

  it("BRANCH_EXISTS 면 BranchExistsError", async () => {
    const { error, BranchExistsError } = await createWith("BRANCH_EXISTS");
    expect(error).toBeInstanceOf(BranchExistsError);
  });

  it("다른 409(이름 중복 등)는 BranchExistsError 가 아니다", async () => {
    const { error, BranchExistsError } = await createWith("NAME_DUPLICATE");
    expect(error).not.toBeInstanceOf(BranchExistsError);
  });
});

