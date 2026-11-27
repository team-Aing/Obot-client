"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useWizardDraft } from "@/components/wizard";
import { createRag } from "@/lib/api/rag";
import type { RagDraft } from "../draft";

// ④ 확인
export default function RagConfirmStep() {
  const { draft } = useWizardDraft<RagDraft>();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSubmit() {
    setPending(true);
    try {
      const rag = await createRag(draft);
      router.push(`/rags/${rag.id}`);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">이대로 만들까요?</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">이름</dt>
        <dd>{draft.name || "-"}</dd>
        <dt className="text-muted-foreground">문서</dt>
        <dd>{draft.documents.length}개</dd>
        <dt className="text-muted-foreground">임베딩</dt>
        <dd>{draft.embeddingModel}</dd>
        <dt className="text-muted-foreground">PR 대상</dt>
        <dd>{draft.repo || "-"}</dd>
      </dl>
      <Button size="lg" onClick={handleSubmit} disabled={pending}>
        RAG 만들기
      </Button>
    </div>
  );
}
