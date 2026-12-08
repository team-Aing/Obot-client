import { mockBots } from "../mocks";
import { branchNameFor } from "../text";
import type { Bot, BotTone } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch } from "./client";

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

export async function getBots(): Promise<Bot[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockBots : [];
  return apiFetch<Bot[]>("/bots");
}

export async function getBot(id: string): Promise<Bot | null> {
  if (USE_MOCK) return (MOCK_SAMPLE ? mockBots : []).find((b) => b.id === id) ?? null;
  return apiFetch<Bot>(`/bots/${id}`);
}

/** 적은 역할을 AI가 시스템 프롬프트로 다듬는다 */
export async function generatePrompt(input: PromptInput): Promise<string> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 1200));
    return [
      `너는 "${input.name}"야. ${input.role.trim()}`,
      "",
      `- 연결된 문서(${input.documentNames.join(", ")})에 있는 내용으로만 답하고, 없으면 모른다고 말해.`,
      "- 답에 쓴 정보는 어느 문서에서 찾았는지 함께 알려줘.",
      `- ${TONE_RULE[input.tone]}, ${input.language}로 짧게 답해.`,
      "- 관계없는 질문에는 정중하게 다른 질문을 부탁해.",
    ].join("\n");
  }
  const { prompt } = await apiFetch<{ prompt: string }>("/bots/prompt", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return prompt;
}

export async function saveBot(input: SaveBotInput): Promise<Bot> {
  if (USE_MOCK) {
    const existing = input.id ? mockBots.find((b) => b.id === input.id) : undefined;
    const { id, ...rest } = input;
    return {
      ...rest,
      id: id ?? `bot_${Date.now()}`,
      slug: existing?.slug ?? branchNameFor(input.name).slice("obot/".length),
      status: existing ? "edited" : "new",
      updatedAt: new Date().toISOString(),
    };
  }
  return input.id
    ? apiFetch<Bot>(`/bots/${input.id}`, { method: "PUT", body: JSON.stringify(input) })
    : apiFetch<Bot>("/bots", { method: "POST", body: JSON.stringify(input) });
}

/** 봇 PR 이 만들 브랜치와 바뀌는 파일 */
export function botPrPlan(bot: Pick<Bot, "slug">) {
  return { branch: `obot/bot-${bot.slug}`, file: `obot_rag/bots/${bot.slug}.md` };
}

export async function sendBotPr(botId: string): Promise<{ prNumber: number }> {
  if (USE_MOCK) return { prNumber: 13 };
  return apiFetch(`/bots/${botId}/pulls`, { method: "POST" });
}

export async function deleteBot(botId: string): Promise<void> {
  if (USE_MOCK) return;
  return apiFetch(`/bots/${botId}`, { method: "DELETE" });
}
