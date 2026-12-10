import { Wizard } from "@/components/wizard";
import { INITIAL_BOT_DRAFT, type BotDraft } from "./draft";
import { BOT_WIZARD_STEPS } from "./steps";

// 봇을 먼저 만들고, 이어서 그 봇이 쓸 문서·임베딩·레포를 고른 뒤 PR 하나로 보낸다
// (Figma "봇 만들기" → "봇 만들기 2" → "문서 업로드" → "임베딩" → "레포선택" → "pr생성")
export default function NewBotLayout({ children }: { children: React.ReactNode }) {
  return (
    <Wizard<BotDraft>
      title="봇 만들기"
      steps={BOT_WIZARD_STEPS}
      cancelHref="/bots"
      initialDraft={INITIAL_BOT_DRAFT}
      autoNext={false}
      variant="bot"
    >
      {children}
    </Wizard>
  );
}
