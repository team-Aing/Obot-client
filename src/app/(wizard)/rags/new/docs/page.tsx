"use client";

import { Input } from "@/components/ui/input";
import { useWizardDraft } from "@/components/wizard";
import type { RagDraft } from "../draft";

// ① 문서
export default function RagDocsStep() {
  const { draft, setDraft } = useWizardDraft<RagDraft>();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">어떤 문서로 RAG를 만들까요?</h1>
      <Input
        placeholder="RAG 이름"
        value={draft.name}
        onChange={(e) => setDraft({ name: e.target.value })}
      />
      {/* TODO: 문서 업로드 */}
    </div>
  );
}
