import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBot, getBots } from "@/lib/api/bot";
import { getRag, getRags } from "@/lib/api/rag";
import type { Rag } from "@/lib/types";
import { BotEdit } from "./_components/bot-edit";

export const metadata: Metadata = { title: "봇 수정" };

// Figma "봇 수정" · "봇 삭제 확인" (헤더 없는 화면)
export default async function BotEditPage({ params }: PageProps<"/bots/[botId]">) {
  const { botId } = await params;
  const [bot, list, bots] = await Promise.all([getBot(botId), getRags(), getBots()]);
  if (!bot) notFound();
  // 목록(GET /rags)에는 문서가 없다: 고를 문서를 보여 주려고 상세를 읽는다
  const rags = (await Promise.all(list.map((r) => getRag(r.id)))).filter((r): r is Rag => r !== null);
  // 봇 목록(GET /bots)에는 rag_id 가 없다: 데이터 이름은 사용자마다 하나뿐이라 이름으로 찾는다
  const ragName = list.find((r) => r.id === bot.ragId)?.name;
  const isLastBot = !bots.some((b) => b.id !== bot.id && b.ragName === ragName);
  return <BotEdit bot={bot} rags={rags} isLastBot={isLastBot} />;
}
