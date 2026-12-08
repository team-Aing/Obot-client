import type { BotFormValue } from "@/components/bot-form";

// 봇 만들기 단계 간 공유하는 입력값
export interface BotDraft extends BotFormValue {
  prompt: string; // 2단계에서 AI가 다듬은 시스템 프롬프트
}
