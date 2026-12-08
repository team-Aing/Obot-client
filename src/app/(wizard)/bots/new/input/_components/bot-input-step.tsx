"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { BotForm } from "@/components/bot-form";
import { useWizardDraft } from "@/components/wizard";
import type { Rag } from "@/lib/types";
import type { BotDraft } from "../../draft";

export function BotInputStep({ rags }: { rags: Rag[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { draft, setDraft } = useWizardDraft<BotDraft>();

  // 처음 들어오면 RAG 고르기 (RAG 만들기 완료 화면에서 ?ragId= 로 들어올 수 있음)
  useEffect(() => {
    if (draft.ragId || rags.length === 0) return;
    const wanted = rags.find((r) => r.id === searchParams.get("ragId")) ?? rags[0];
    setDraft({ ragId: wanted.id, documentIds: wanted.documents.map((d) => d.id) });
  }, [draft.ragId, rags, searchParams, setDraft]);

  const hint =
    rags.length === 0
      ? "RAG를 연결하면 프롬프트를 만들 수 있어요"
      : !draft.name.trim() || draft.documentIds.length === 0 || !draft.role.trim()
        ? "이름 · 문서 · 역할을 채우면 프롬프트를 만들 수 있어요"
        : undefined;

  return (
    <div className="mx-auto max-w-[642.4px] pt-[51px]">
      <div className="text-center">
        <h1 className="text-[38.54px] font-bold text-app-title">어떤 봇을 만들까요?</h1>
        <p className="mt-4 text-[16.06px] text-app-body">역할만 적어 주세요. 시스템 프롬프트는 AI가 다듬어요.</p>
      </div>

      <div className="mt-[46px]">
        <BotForm value={draft} onChange={(patch) => setDraft({ ...patch, prompt: "" })} rags={rags} />
      </div>

      <div className="mt-10 flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={Boolean(hint)}
          onClick={() => router.push("/bots/new/confirm")}
          className="flex h-[49.8px] w-[220px] items-center justify-center gap-2 rounded-[12.85px] bg-app-btn text-[15.26px] font-semibold text-white disabled:bg-app-disabled disabled:text-app-disabled-text"
        >
          <Image unoptimized src="/icons/sparkle-white.svg" alt="" width={12.86} height={12.86} className={hint ? "opacity-40" : ""} />
          프롬프트 만들기
        </button>
        {hint && <p className="text-[13px] text-app-faint">{hint}</p>}
      </div>
    </div>
  );
}
