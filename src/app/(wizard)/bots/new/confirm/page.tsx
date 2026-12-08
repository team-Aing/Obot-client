import { getRags } from "@/lib/api/rag";
import { BotConfirmStep } from "./_components/bot-confirm-step";

// Figma "봇 만들기 2" · "프롬프트 만드는 중"
export default async function BotConfirmPage() {
  const rags = await getRags();
  return <BotConfirmStep rags={rags} />;
}
