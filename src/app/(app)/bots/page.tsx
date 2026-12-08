import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBots } from "@/lib/api/bot";

export const metadata: Metadata = { title: "봇" };

export default async function BotsPage() {
  const bots = await getBots();

  return (
    // 나의 RAG 화면과 같은 폭·여백
    <div className="mx-auto flex w-full max-w-[1022px] flex-col gap-9 px-4 pt-[61px] pb-20 leading-[1.2]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[44px] font-bold text-app-title">봇</h1>
        <Link
          href="/bots/new/input"
          className="mb-[-1.5px] flex h-[50px] items-center justify-center gap-2 rounded-full bg-app-btn px-[26px] text-base leading-[1.4] font-semibold text-white"
        >
          <Image unoptimized src="/icons/plus-white.svg" alt="" width={16} height={16} className="p-[2.67px]" />
          봇 만들기
        </Link>
      </div>

      {bots.length === 0 ? (
        <p className="py-16 text-center text-app-muted">
          아직 만든 봇이 없어요.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {bots.map((bot) => (
            <li key={bot.id}>
              <Card>
                <CardHeader>
                  <CardTitle>{bot.name}</CardTitle>
                  <CardDescription>RAG: {bot.ragId}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
