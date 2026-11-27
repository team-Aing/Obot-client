"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useWizardDraft } from "@/components/wizard";
import { createBot } from "@/lib/api/bot";
import type { BotDraft } from "../draft";

// ② 확인
export default function BotConfirmStep() {
  const { draft } = useWizardDraft<BotDraft>();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSubmit() {
    setPending(true);
    try {
      await createBot(draft);
      router.push("/bots");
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
        <dt className="text-muted-foreground">말투</dt>
        <dd>{draft.tone === "formal" ? "존댓말" : "반말"}</dd>
      </dl>
      <Button size="lg" onClick={handleSubmit} disabled={pending}>
        봇 만들기
      </Button>
    </div>
  );
}
