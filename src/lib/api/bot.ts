import { mockBots } from "../mocks";
import { branchNameFor } from "../text";
import type { Bot, BotTone, PullRequestSummary, Rag } from "../types";
import { ApiError, MOCK_SAMPLE, USE_MOCK, apiFetch, apiFetchOrNull } from "./client";
import { openPullRequest } from "./pull-request";
import { BranchExistsError, createRag, type CreateRagInput } from "./rag";

export const TONE_LABEL: Record<BotTone, string> = {
  friendly: "친근하게",
  polite: "정중하게",
  concise: "간결하게",
};

const TONE_RULE: Record<BotTone, string> = {
  friendly: "친근한 말투로",
  polite: "정중한 말투로",
  concise: "간결한 말투로",
};

export interface PromptInput {
  name: string;
  role: string;
  documentNames: string[];
  tone: BotTone;
  language: string;
}

export interface SaveBotInput {
  id?: string; // 없으면 새 봇
  name: string;
  ragId: string;
  documentIds: string[];
  role: string;
  tone: BotTone;
  language: string;
  prompt: string;
}

// 명세서 응답 (camelCase 로 바꾼 뒤): bot_id · system_prompt 만 이름이 다르다
type RawBot = Omit<Bot, "id" | "prompt"> & { botId: string; systemPrompt: string };

function fromRawBot({ botId, systemPrompt, ...rest }: RawBot): Bot {
  return { id: botId, prompt: systemPrompt, ...rest };
}

export async function getBots(): Promise<Bot[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockBots : [];
  const { bots } = await apiFetch<{ pendingCount: number; bots: RawBot[] }>("/bots");
  return bots.map(fromRawBot);
}

export async function getBot(id: string): Promise<Bot | null> {
  if (USE_MOCK) return (MOCK_SAMPLE ? mockBots : []).find((b) => b.id === id) ?? null;
  const raw = await apiFetchOrNull<RawBot>(`/bots/${id}`);
  return raw && fromRawBot(raw);
}

/** 적은 역할을 AI가 시스템 프롬프트로 다듬는다 */
export async function generatePrompt(input: PromptInput): Promise<string> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 1200));
    return [
      `너는 "${input.name}"야. ${input.role.trim()}`,
      "",
      input.documentNames.length > 0
        ? `- 연결된 문서(${input.documentNames.join(", ")})에 있는 내용으로만 답하고, 없으면 모른다고 말해.`
        : "- 연결한 문서에 있는 내용으로만 답하고, 없으면 모른다고 말해.",
      "- 답에 쓴 정보는 어느 문서에서 찾았는지 함께 알려줘.",
      `- ${TONE_RULE[input.tone]}, ${input.language}로 짧게 답해.`,
      "- 관계없는 질문에는 정중하게 다른 질문을 부탁해.",
    ].join("\n");
  }
  // TODO(다음 PR): 명세서 요청에는 rag_id 도 있다. 위저드가 RAG 를 먼저 만들게 되면 함께 보낸다
  const { systemPrompt } = await apiFetch<{ systemPrompt: string }>("/bots/prompt-draft", {
    method: "POST",
    json: input,
  });
  return systemPrompt;
}

export interface CreateBotInput {
  name: string;
  role: string;
  tone: BotTone;
  language: string;
  prompt: string;
  rag: CreateRagInput; // 이 봇이 답할 때 쓸 데이터: 봇과 함께 만들어 같은 PR에 넣는다
}

export interface CreatedBot {
  bot: Bot;
  rag: Rag;
  pr: PullRequestSummary;
}

/**
 * 봇 만들기 마지막 단계: 봇 + 그 봇이 쓸 데이터를 만들고 레포에 PR 하나를 연다.
 * TODO(다음 PR): 실제 API 는 명세서의 단계별 호출(RAG 생성 → 문서 → PR 대상 → 봇 저장 → PR)로 바꾼다
 */
export async function createBot(input: CreateBotInput): Promise<CreatedBot> {
  if (USE_MOCK) {
    const { rag, pr } = await createRag(input.rag);
    const slug = branchNameFor(input.name).slice("obot/".length);
    const bot: Bot = {
      id: `bot_${Date.now()}`,
      slug,
      name: input.name,
      ragId: rag.id,
      documentIds: rag.documents.map((d) => d.id),
      role: input.role,
      tone: input.tone,
      language: input.language,
      prompt: input.prompt,
      status: "pr_open",
      prNumber: pr.number,
      updatedAt: new Date().toISOString(),
    };
    // 봇 프롬프트 파일은 데이터 파일들 다음, .env.example 앞에 넣는다
    const files = [...pr.files];
    const at = files.findIndex((f) => f.path === ".env.example");
    files.splice(at < 0 ? files.length : at, 0, { path: botPrPlan(bot).file, tag: "자동 생성" });
    return { bot, rag, pr: { ...pr, title: `obot: ${input.name} 챗봇 추가`, files } };
  }
  try {
    return await apiFetch<CreatedBot>("/bots", { method: "POST", json: input });
  } catch (e) {
    if (e instanceof ApiError && e.code === "BRANCH_EXISTS") throw new BranchExistsError(input.rag.newBranch);
    throw e;
  }
}

export async function saveBot(input: SaveBotInput): Promise<Bot> {
  if (USE_MOCK) {
    const existing = input.id ? mockBots.find((b) => b.id === input.id) : undefined;
    const { id, ...rest } = input;
    return {
      ...rest,
      id: id ?? `bot_${Date.now()}`,
      slug: existing?.slug ?? branchNameFor(input.name).slice("obot/".length),
      status: existing ? "modified" : "draft",
      updatedAt: new Date().toISOString(),
    };
  }
  const { id, prompt, ...fields } = input;
  const raw = id
    ? await apiFetch<RawBot>(`/bots/${id}`, { method: "PATCH", json: { ...fields, systemPrompt: prompt } })
    : await apiFetch<RawBot>("/bots", {
        method: "POST",
        json: { ...fields, slug: branchNameFor(input.name).slice("obot/".length), systemPrompt: prompt },
      });
  return fromRawBot(raw);
}

/** 봇 PR 이 만들 브랜치와 바뀌는 파일 */
export function botPrPlan(bot: Pick<Bot, "slug">) {
  return { branch: `obot/bot-${bot.slug}`, file: `obot_rag/bots/${bot.slug}.md` };
}

/** 봇 변경 PR: 명세서에는 봇 전용 PR 이 없어 연결된 RAG 의 pull-requests 로 bot_id 와 함께 보낸다 */
export async function sendBotPr(bot: Pick<Bot, "id" | "ragId">): Promise<{ prNumber: number }> {
  if (USE_MOCK) return { prNumber: 13 };
  return openPullRequest(bot.ragId, { type: "update", botId: bot.id });
}

export async function deleteBot(botId: string): Promise<void> {
  if (USE_MOCK) return;
  return apiFetch(`/bots/${botId}`, { method: "DELETE" });
}
