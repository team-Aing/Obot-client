import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBot } from "@/lib/api/bot";
import { getRags } from "@/lib/api/rag";
import { BotEdit } from "./_components/bot-edit";

export const metadata: Metadata = { title: "봇 수정" };

// Figma "봇 수정" · "봇 삭제 확인" (헤더 없는 화면)
export default async function BotEditPage({ params }: PageProps<"/bots/[botId]">) {
  const { botId } = await params;
  const [bot, rags] = await Promise.all([getBot(botId), getRags()]);
  if (!bot) notFound();
  return <BotEdit bot={bot} rags={rags} />;
}
