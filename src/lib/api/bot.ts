import { mockBots } from "../mocks";
import type { Bot, Tone } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch } from "./client";

export interface CreateBotInput {
  name: string;
  ragId: string;
  tone: Tone;
}

export async function getBots(): Promise<Bot[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockBots : [];
  return apiFetch<Bot[]>("/bots");
}

export async function createBot(input: CreateBotInput): Promise<Bot> {
  if (USE_MOCK) {
    return { id: `bot_${Date.now()}`, ...input, createdAt: new Date().toISOString() };
  }
  return apiFetch<Bot>("/bots", { method: "POST", body: JSON.stringify(input) });
}
