"use client";

import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useWizardDraft } from "@/components/wizard";
import type { Tone } from "@/lib/types";
import type { BotDraft } from "../draft";

// ① 입력
export default function BotInputStep() {
  const { draft, setDraft } = useWizardDraft<BotDraft>();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">봇 정보를 입력해주세요</h1>
      <Input
        placeholder="봇 이름"
        value={draft.name}
        onChange={(e) => setDraft({ name: e.target.value })}
      />
      {/* TODO: 연결할 RAG 선택 */}
      <SegmentedControl<Tone>
        aria-label="말투"
        value={draft.tone}
        onChange={(tone) => setDraft({ tone })}
        options={[
          { value: "formal", label: "존댓말" },
          { value: "casual", label: "반말" },
        ]}
      />
    </div>
  );
}
