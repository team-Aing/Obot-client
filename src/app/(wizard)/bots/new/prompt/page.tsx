import { BotPromptStep } from "./_components/bot-prompt-step";

// 위저드는 저장해 둔 입력값을 읽은 뒤에 단계 화면을 그려서(서버에서는 비어 있음) instant navigation 검사에서 뺀다
export const instant = false;

// Figma "봇 만들기 2" · "프롬프트 만드는 중"
export default function BotPromptPage() {
  return <BotPromptStep />;
}
