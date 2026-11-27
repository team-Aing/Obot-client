"use client";

import { Input } from "@/components/ui/input";
import { useWizardDraft } from "@/components/wizard";
import type { RagDraft } from "../draft";

// ③ PR 대상
export default function RagTargetStep() {
  const { draft, setDraft } = useWizardDraft<RagDraft>();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">어느 저장소로 PR을 보낼까요?</h1>
      <Input
        placeholder="owner/repo"
        value={draft.repo}
        onChange={(e) => setDraft({ repo: e.target.value })}
      />
    </div>
  );
}
