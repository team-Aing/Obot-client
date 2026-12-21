import { BotEmbeddingStep } from "./_components/bot-embedding-step";

// 위저드는 저장해 둔 입력값을 읽은 뒤에 단계 화면을 그려서(서버에서는 비어 있음) instant navigation 검사에서 뺀다
export const instant = false;

export default function BotEmbeddingPage() {
  return <BotEmbeddingStep />;
}
