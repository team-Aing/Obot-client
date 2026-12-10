import { mockBots } from "../mocks";
import { branchNameFor } from "../text";
import type { Bot, BotStatus, BotTone, PullRequestSummary, Rag } from "../types";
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
  documentNames: string[]; // 목업 문구용
  ragId?: string; // 명세서 요청 rag_id · doc_ids. 봇 만들기 위저드는 아직 RAG 를 먼저 만들지 않아 비어 있다
  documentIds?: string[];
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

// 명세서 언어 값은 코드(ko). 화면은 글자(한국어)
const LANGUAGE_CODE: Record<string, string> = { 한국어: "ko", English: "en", 日本語: "ja" };
const toLanguageCode = (label: string) => LANGUAGE_CODE[label] ?? label;
const fromLanguageCode = (code: string) =>
  Object.keys(LANGUAGE_CODE).find((label) => LANGUAGE_CODE[label] === code) ?? code;

// 명세서 응답 (camelCase 로 바꾼 뒤)
interface RawBotDetail {
  botId: string;
  name: string;
  slug: string;
  ragId: string;
  docIds: string[];
  role: string;
  tone: BotTone;
  language: string;
  systemPrompt: string;
  status: BotStatus;
  prNumber?: number | null;
  updatedAt: string;
}

interface RawBotListItem {
  botId: string;
  name: string;
  slug: string;
  ragName: string;
  documents: string[];
  repo: string;
  status: BotStatus;
  prNumber: number | null;
}

function fromRawBotDetail(raw: RawBotDetail): Bot {
  return {
    id: raw.botId,
    name: raw.name,
    slug: raw.slug,
    ragId: raw.ragId,
    documentIds: raw.docIds,
    role: raw.role,
    tone: raw.tone,
    language: fromLanguageCode(raw.language),
    prompt: raw.systemPrompt,
    status: raw.status,
    ...(raw.prNumber ? { prNumber: raw.prNumber } : {}),
    updatedAt: raw.updatedAt,
  };
}

// 목록에는 rag_id · doc_ids · 프롬프트가 없다: 화면에 필요한 이름만 채운다
function fromRawBotListItem(raw: RawBotListItem): Bot {
  return {
    id: raw.botId,
    name: raw.name,
    slug: raw.slug,
    ragId: "",
    documentIds: [],
    role: "",
    tone: "friendly",
    language: "",
    prompt: "",
    status: raw.status,
    ...(raw.prNumber ? { prNumber: raw.prNumber } : {}),
    updatedAt: "",
    ragName: raw.ragName,
    documentNames: raw.documents,
    repo: raw.repo,
  };
}

export async function getBots(): Promise<Bot[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockBots : [];
  const { bots } = await apiFetch<{ pendingCount: number; bots: RawBotListItem[] }>("/bots");
  return bots.map(fromRawBotListItem);
}

export async function getBot(id: string): Promise<Bot | null> {
  if (USE_MOCK) return (MOCK_SAMPLE ? mockBots : []).find((b) => b.id === id) ?? null;
  const raw = await apiFetchOrNull<RawBotDetail>(`/bots/${id}`);
  return raw && fromRawBotDetail(raw);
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
  // TODO(다음 PR): 봇 만들기 위저드가 RAG 를 먼저 만들게 되면 rag_id · doc_ids 도 채워진다
  const { systemPrompt } = await apiFetch<{ systemPrompt: string }>("/bots/prompt-draft", {
    method: "POST",
    json: {
      name: input.name,
      ragId: input.ragId,
      docIds: input.documentIds,
      role: input.role,
      tone: input.tone,
      language: toLanguageCode(input.language),
    },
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
  const fields = {
    name: input.name,
    ragId: input.ragId,
    docIds: input.documentIds,
    role: input.role,
    tone: input.tone,
    language: toLanguageCode(input.language),
    systemPrompt: input.prompt,
  };
  if (input.id) {
    return fromRawBotDetail(await apiFetch<RawBotDetail>(`/bots/${input.id}`, { method: "PATCH", json: fields }));
  }
  // 봇 저장 응답은 bot_id · slug · status 만 준다: 나머지는 보낸 값으로 채운다
  const slug = branchNameFor(input.name).slice("obot/".length);
  const created = await apiFetch<{ botId: string; slug: string; status: BotStatus }>("/bots", {
    method: "POST",
    json: { ...fields, slug },
  });
  return { ...input, id: created.botId, slug: created.slug, status: created.status, updatedAt: new Date().toISOString() };
}

/** 봇 PR 이 만들 브랜치와 바뀌는 파일 */
export function botPrPlan(bot: Pick<Bot, "slug">) {
  return { branch: `obot/bot-${bot.slug}`, file: `obot_rag/bots/${bot.slug}.md` };
}

/** 봇 PR: 연결된 RAG 의 pull-requests 에 type bot 으로 보낸다. 목록에는 rag_id 가 없어 상세에서 찾는다 */
export async function sendBotPr(botId: string): Promise<{ prNumber: number }> {
  if (USE_MOCK) return { prNumber: 13 };
  const bot = await apiFetch<RawBotDetail>(`/bots/${botId}`);
  return openPullRequest(bot.ragId, { type: "bot", botId });
}

export async function deleteBot(botId: string): Promise<void> {
  if (USE_MOCK) return;
  return apiFetch(`/bots/${botId}`, { method: "DELETE" });
}
