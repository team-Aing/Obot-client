"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";
import { ErrorText } from "@/components/ui/error-text";
import { useWizardDraft } from "@/components/wizard";
import { setRagEmbedding } from "@/lib/api/rag";
import type { EmbeddingKind } from "@/lib/types";
import type { BotDraft } from "../draft";

const OPTIONS: {
  value: EmbeddingKind;
  label: string;
  price: string;
  desc: string;
  points: string[];
}[] = [
  {
    value: "obot",
    label: "OBot 임베딩",
    price: "무료",
    desc: "OBot이 발급한 키 하나면 끝이에요",
    points: ["키 하나만 .env에 넣으면 돼요", "임베딩 비용이 들지 않아요", "공유 서버라 느릴 수 있어요"],
  },
  {
    value: "user",
    label: "내 임베딩 API",
    price: "유료",
    desc: "개인이 가지고 있는 키를 그대로 써요",
    points: ["빠르고 안정적이에요", "OBot 서버 없이 돌아가요", "비용은 내 계정에서 나가요"],
  },
];

// Figma "임베딩" (36:930 무료 선택 · 338:654 유료 선택). 유료여도 API 종류는 묻지 않는다
export default function BotEmbeddingStep() {
  const router = useRouter();
  const { draft, setDraft } = useWizardDraft<BotDraft>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 다듬기 단계에서 만든 RAG 와 방식이 다를 때만 바꾼다. 문서보다 먼저 고르므로 보통은 다시 만들 인덱스가 없다
  async function next() {
    const { ragId, embedding, savedEmbedding } = draft;
    setError(null);
    if (ragId && embedding !== savedEmbedding) {
      setSaving(true);
      try {
        await setRagEmbedding(ragId, embedding);
        setDraft({ savedEmbedding: embedding });
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : "임베딩 방식을 바꾸지 못했어요. 다시 눌러 주세요");
        return;
      } finally {
        setSaving(false);
      }
    }
    router.push("/bots/new/docs");
  }

  return (
    <div className="mx-auto max-w-[724px] pt-[49px]">
      <div className="text-center">
        <h1 className="text-[36.96px] font-bold text-app-text">확인해 주세요</h1>
        <p className="mt-[15px] text-[16.8px] text-app-muted">
          고른 방식에 따라 내 서비스 .env에 넣을 키가 정해져요.
        </p>
      </div>

      <div role="radiogroup" aria-label="임베딩 방식" className="mt-[42px] grid gap-[14.8px] sm:grid-cols-2">
        {OPTIONS.map((option) => {
          const selected = draft.embedding === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setDraft({ embedding: option.value })}
              className={cn(
                "flex min-h-[380px] flex-col rounded-[20px] border-2 bg-app-surface px-[26px] pt-[29px] pb-8 text-left",
                selected ? "border-app-check-ink" : "border-transparent",
              )}
            >
              <span className="flex items-start justify-between">
                <span className="text-[12.6px] text-app-accent">{option.label}</span>
                {selected ? (
                  <span className="flex size-[22.68px] items-center justify-center rounded-full bg-app-check-ink">
                    <Image unoptimized src="/icons/check-white-md.svg" alt="" width={10.62} height={7.68} className="dark:invert" />
                  </span>
                ) : (
                  <span className="size-[22.68px] rounded-full border-[1.5px] border-app-radio" />
                )}
              </span>
              <span className="mt-[21px] text-[31.92px] font-bold text-app-text">{option.price}</span>
              <span className="mt-[7px] text-[15.12px] text-app-muted">{option.desc}</span>
              <span className="mt-[21px] h-[0.84px] bg-app-card-line" />
              <span className="mt-5 flex gap-3">
                <Image
                  unoptimized
                  src="/icons/checks-3.svg"
                  alt=""
                  width={11.68}
                  height={73}
                  className="mt-[5.8px] shrink-0"
                />
                <span className="flex flex-col gap-[14.3px] text-[15.12px] leading-[18px] text-app-title">
                  {option.points.map((point) => (
                    <span key={point}>{point}</span>
                  ))}
                </span>
              </span>
            </button>
          );
        })}
      </div>


      <p className="mt-5 text-center text-[12.6px] leading-[21px] text-app-muted">
        답변 AI 비용은 따로예요. 마지막 단계에서 OBot LLM을 고르면 답변도 무료로 쓸 수 있어요.
        <br />
        방식을 바꾸면 인덱스를 다시 만들어야 해요.
      </p>

      <div className="mt-9 flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={next}
          className="h-[47.88px] w-[210px] rounded-[10px] bg-brand text-base font-semibold text-white disabled:bg-app-disabled disabled:text-app-disabled-text"
        >
          {draft.embedding === "obot" ? "무료로 계속" : "내 API로 계속"}
        </button>
        {error && <ErrorText>{error}</ErrorText>}
      </div>
    </div>
  );
}
