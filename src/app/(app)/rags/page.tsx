import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { RagStatusBadge } from "@/components/rag-status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getRags } from "@/lib/api/rag";

export const metadata: Metadata = { title: "나의 RAG" };

// 로그인 후 첫 화면
export default async function RagsPage() {
  const rags = await getRags();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">나의 RAG</h1>
        <Link href="/rags/new/docs" className={buttonVariants()}>
          <PlusIcon /> RAG 만들기
        </Link>
      </div>

      {rags.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          아직 만든 RAG가 없어요.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {rags.map((rag) => (
            <li key={rag.id}>
              <Link href={`/rags/${rag.id}`}>
                <Card className="transition-colors hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {rag.name}
                      <RagStatusBadge status={rag.status} />
                    </CardTitle>
                    <CardDescription>
                      {rag.repo} · 문서 {rag.documentCount}개
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
