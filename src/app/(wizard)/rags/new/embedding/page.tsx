"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useWizardDraft } from "@/components/wizard";
import type { RagDraft } from "../draft";

// ② 임베딩
export default function RagEmbeddingStep() {
  const { draft, setDraft } = useWizardDraft<RagDraft>();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">임베딩 모델을 골라주세요</h1>
      <SegmentedControl
        aria-label="임베딩 모델"
        value={draft.embeddingModel}
        onChange={(embeddingModel) => setDraft({ embeddingModel })}
        options={[
          { value: "text-embedding-3-small", label: "small" },
          { value: "text-embedding-3-large", label: "large" },
        ]}
      />
      <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
        LLM 키는 OBot에 주지 않아요.
      </p>
    </div>
  );
}
