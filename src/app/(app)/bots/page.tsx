import type { Metadata } from "next";
import { Suspense } from "react";
import { getBots } from "@/lib/api/bot";
import { getRags } from "@/lib/api/rag";
import { BotList } from "./_components/bot-list";

export const metadata: Metadata = { title: "봇" };

// Figma "봇 목록" · "저장 완료" · "PR 보내기 확인" · "PR 보냄"
export default async function BotsPage() {
  const [bots, rags] = await Promise.all([getBots(), getRags()]);
  return (
    // 저장 직후 ?saved= 를 읽으므로 Suspense 필요 (cacheComponents)
    <Suspense>
      <BotList initialBots={bots} rags={rags} />
    </Suspense>
  );
}
