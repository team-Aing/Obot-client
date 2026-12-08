import { getRags } from "@/lib/api/rag";
import { BotInputStep } from "./_components/bot-input-step";

// Figma "봇 만들기" · "연결할 RAG가 없을 때"
export default async function BotInputPage() {
  const rags = await getRags();
  return <BotInputStep rags={rags} />;
}
