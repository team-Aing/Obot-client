"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useWizardDraft } from "@/components/wizard";
import type { EmbeddingKind, EmbeddingProvider } from "@/lib/types";
import { PROVIDERS, type RagDraft } from "../draft";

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
    desc: "Obot이 발급한 키 하나면 끝이에요",
    points: ["키 하나만 .env에 넣으면 돼요", "임베딩 비용이 들지 않아요", "공유 서버라 느릴 수 있어요"],
  },
  {
    value: "custom",
    label: "내 임베딩 API",
    price: "유료",
    desc: "이미 쓰는 임베딩 API를 그대로 써요",
    points: ["빠르고 안정적이에요", "Obot 서버 없이 돌아가요", "비용은 내 계정에서 나가요"],
  },
];

// Figma "임베딩" · "임베딩 · 내 임베딩 API 선택"
export default function RagEmbeddingStep() {
  const router = useRouter();
  const { draft, setDraft } = useWizardDraft<RagDraft>();
  const provider = PROVIDERS[draft.provider];

  function chooseProvider(value: EmbeddingProvider) {
    setDraft({ provider: value, model: PROVIDERS[value].models[0] ?? "" });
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
                "flex min-h-[380px] flex-col rounded-[20px] border-2 bg-white px-[26px] pt-[29px] pb-8 text-left",
                selected ? "border-app-check-ink" : "border-transparent",
              )}
            >
              <span className="flex items-start justify-between">
                <span className="text-[12.6px] text-app-accent">{option.label}</span>
                {selected ? (
                  <span className="flex size-[22.68px] items-center justify-center rounded-full bg-app-check-ink">
                    <Image unoptimized src="/icons/check-white-md.svg" alt="" width={10.62} height={7.68} />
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

      {draft.embedding === "custom" && (
        <section className="mt-5 flex flex-col gap-3.5 rounded-[16px] bg-white px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2 leading-[1.4]">
            <h2 className="text-[15px] font-semibold text-app-text">어떤 API를 쓰나요?</h2>
            <p className="text-[13px] text-app-faint">OpenAI 호환 API면 무엇이든 돼요</p>
          </div>
          <SegmentedControl
            aria-label="임베딩 API"
            value={draft.provider}
            onChange={chooseProvider}
            options={(Object.keys(PROVIDERS) as EmbeddingProvider[]).map((value) => ({
              value,
              label: PROVIDERS[value].label,
            }))}
          />
          <label className="flex h-[46px] items-center justify-between gap-3 rounded-[10px] bg-canvas px-3.5 text-sm leading-[1.4]">
            <span className="text-app-muted">모델</span>
            {provider.models.length > 0 ? (
              <span className="relative flex items-center">
                <select
                  value={draft.model}
                  onChange={(e) => setDraft({ model: e.target.value })}
                  className="appearance-none bg-transparent pr-[22px] text-right font-medium text-app-text outline-none"
                >
                  {provider.models.map((model) => (
                    <option key={model}>{model}</option>
                  ))}
                </select>
                <Image
                  unoptimized
                  src="/icons/chevron-down.svg"
                  alt=""
                  width={9.33}
                  height={5.33}
                  className="pointer-events-none absolute right-[3.3px]"
                />
              </span>
            ) : (
              <input
                value={draft.model}
                onChange={(e) => setDraft({ model: e.target.value })}
                placeholder="모델 이름"
                className="min-w-0 flex-1 bg-transparent text-right font-medium text-app-text outline-none placeholder:text-app-faint"
              />
            )}
          </label>
          <p className="flex items-start gap-1.5 text-[13px] leading-[1.4] text-app-muted">
            <Image unoptimized src="/icons/lock-sm.svg" alt="" width={11.67} height={12.83} className="mt-[2px] shrink-0" />
            키 값은 OBot에 넣지 않아요. 내 서비스 .env의 {provider.envKey}에만 넣으면 돼요.
          </p>
        </section>
      )}

      <p className="mt-5 text-center text-[12.6px] leading-[21px] text-app-muted">
        답변 AI 비용은 따로예요. 4단계에서 Ollama를 고르면 답변도 무료로 쓸 수 있어요.
        <br />
        방식을 바꾸면 인덱스를 다시 만들어야 해요.
      </p>

      <div className="mt-9 flex justify-center">
        <button
          type="button"
          disabled={draft.embedding === "custom" && !draft.model.trim()}
          onClick={() => router.push("/rags/new/docs")}
          className="h-[47.88px] w-[210px] rounded-[10px] bg-brand text-base font-semibold text-white disabled:bg-app-disabled disabled:text-app-disabled-text"
        >
          {draft.embedding === "obot" ? "무료로 계속" : "내 API로 계속"}
        </button>
      </div>
    </div>
  );
}
