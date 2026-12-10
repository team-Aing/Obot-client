import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBot } from "@/lib/api/bot";
import { getRag, getRags } from "@/lib/api/rag";
import type { Rag } from "@/lib/types";
import { BotEdit } from "./_components/bot-edit";

export const metadata: Metadata = { title: "봇 수정" };

// Figma "봇 수정" · "봇 삭제 확인" (헤더 없는 화면)
export default async function BotEditPage({ params }: PageProps<"/bots/[botId]">) {
  const { botId } = await params;
  const [bot, list] = await Promise.all([getBot(botId), getRags()]);
  if (!bot) notFound();
  // 목록(GET /rags)에는 문서가 없다: 고를 문서를 보여 주려고 상세를 읽는다
  const rags = (await Promise.all(list.map((r) => getRag(r.id)))).filter((r): r is Rag => r !== null);
  return <BotEdit bot={bot} rags={rags} />;
}
