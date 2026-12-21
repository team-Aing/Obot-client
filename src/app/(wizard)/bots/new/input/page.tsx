import { BotInputStep } from "./_components/bot-input-step";

// 위저드는 저장해 둔 입력값을 읽은 뒤에 단계 화면을 그려서(서버에서는 비어 있음) instant navigation 검사에서 뺀다
export const instant = false;

// Figma "봇 만들기": 봇을 먼저 만들고, 문서는 다음 단계에서 넣는다
export default function BotInputPage() {
  return <BotInputStep />;
}
