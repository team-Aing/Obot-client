import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBots } from "@/lib/api/bot";

export const metadata: Metadata = { title: "봇" };

export default async function BotsPage() {
  const bots = await getBots();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">봇</h1>
        <Link href="/bots/new/input" className={buttonVariants()}>
          <PlusIcon /> 봇 만들기
        </Link>
      </div>

      {bots.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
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
