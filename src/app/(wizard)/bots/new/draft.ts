import type { Tone } from "@/lib/types";

// 봇 만들기 단계 간 공유하는 입력값
export interface BotDraft {
  name: string;
  ragId: string;
  tone: Tone;
}
