"use client";

import { Wizard } from "@/components/wizard";
import { cancelRag } from "@/lib/api/rag";
import { INITIAL_BOT_DRAFT, restoreBotDraft, type BotDraft } from "./draft";
import { BOT_WIZARD_STEPS } from "./steps";

// 봇을 먼저 만들고, 이어서 그 봇이 쓸 임베딩·문서·레포를 고른 뒤 PR 하나로 보낸다
// (Figma "봇 만들기" → "봇 만들기 2" → "임베딩" → "문서 업로드" → "레포선택" → "pr생성")
// 입력값은 탭의 sessionStorage 에 남겨 두어 새로고침해도 이어서 한다 (restoreBotDraft 를 넘기려고 클라이언트 컴포넌트)
export default function NewBotLayout({ children }: { children: React.ReactNode }) {
  return (
    <Wizard<BotDraft>
      title="봇 만들기"
      steps={BOT_WIZARD_STEPS}
      cancelHref="/bots"
      initialDraft={INITIAL_BOT_DRAFT}
      storageKey="obot:bot-draft"
      restoreDraft={restoreBotDraft}
      autoNext={false}
      variant="bot"
      // 서버에 만들던 RAG(draft · 올린 문서 · 키)도 지운다. 실패해도 나가는 건 막지 않는다
      onQuit={(draft) => {
        if (draft.ragId) cancelRag(draft.ragId).catch(() => {});
      }}
    >
      {children}
    </Wizard>
  );
}
