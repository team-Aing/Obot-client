"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { BotForm } from "@/components/bot-form";
import { useWizardDraft } from "@/components/wizard";
import type { BotDraft } from "../../draft";

// 봇 만들기 1단계: 데이터 없이 이름 · 역할 · 말투만 적는다. 문서는 3단계에서 넣는다
export function BotInputStep() {
  const router = useRouter();
  const { draft, setDraft } = useWizardDraft<BotDraft>();

  const hint = !draft.name.trim() || !draft.role.trim() ? "이름 · 역할을 채우면 프롬프트를 만들 수 있어요" : undefined;

  return (
    <div className="mx-auto max-w-[642.4px] pt-[51px]">
      <div className="text-center">
        <h1 className="text-[38.54px] font-bold text-app-title">어떤 봇을 만들까요?</h1>
        <p className="mt-4 text-[16.06px] text-app-body">역할만 적어 주세요. 시스템 프롬프트는 AI가 다듬어요.</p>
      </div>

      <div className="mt-[46px]">
        <BotForm value={draft} onChange={(patch) => setDraft({ ...patch, prompt: "" })} />
      </div>

      <div className="mt-10 flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={Boolean(hint)}
          onClick={() => router.push("/bots/new/prompt")}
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
