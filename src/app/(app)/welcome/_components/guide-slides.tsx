"use client";

import { ArrowLeft, ArrowRight, Check, FileText, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import { cn } from "cn";

// 처음 가입한 사람에게 보여 주는 사용법: 발표 자료처럼 한 장씩 넘긴다 (피그마에 없어 환영 화면 카드 스타일로 만듦)
// 그림은 실제 봇 만들기 화면을 작게 옮긴 것이라 그 화면의 문구를 바꾸면 여기도 맞춘다
const SLIDES: { title: string; desc: string; art: React.ReactNode }[] = [
  {
    title: "봇의 역할을 적어요",
    desc: "이름과 역할만 적으면 돼요. “쇼핑몰 상품을 안내해 줘”처럼 편하게 써도 괜찮아요.",
    art: (
      <Card>
        <Field label="봇 이름">쇼핑 도우미</Field>
        <Field label="봇 역할">쇼핑몰 상품을 안내해 줘</Field>
      </Card>
    ),
  },
  {
    title: "프롬프트는 AI가 써 줘요",
    desc: "적은 역할을 보고 AI가 봇의 지시문을 만들어요. 마음에 안 드는 부분은 직접 고칠 수 있어요.",
    art: (
      <Card>
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-app-accent">
          <Sparkles size={14} /> AI가 만든 프롬프트
        </p>
        <p className="rounded-[10px] bg-canvas px-3.5 py-3 text-[13px] leading-[1.7] text-app-title">
          너는 쇼핑몰의 상품 안내 도우미야. 문서에 있는 내용으로만 친절하게 답해.
        </p>
      </Card>
    ),
  },
  {
    title: "문서를 올려요",
    desc: "봇은 올린 문서에서 답을 찾아요. JSON, JSONL, CSV 파일을 올릴 수 있고, 엑셀은 CSV로 저장해서 올려 주세요.",
    art: (
      <Card>
        {["상품목록.csv", "자주묻는질문.json"].map((name) => (
          <p key={name} className="flex items-center gap-2.5 rounded-[10px] bg-canvas px-3.5 py-3 text-[13px] text-app-title">
            <FileText size={16} className="shrink-0 text-app-muted" />
            <span className="flex-1">{name}</span>
            <Check size={16} strokeWidth={2.5} className="shrink-0 text-app-accent" />
          </p>
        ))}
      </Card>
    ),
  },
  {
    title: "PR 받을 레포를 골라요",
    desc: "챗봇을 넣을 내 GitHub 레포를 고르면 OBot이 코드를 PR로 보내요. 기존 브랜치는 직접 바꾸지 않아요.",
    art: (
      <Card>
        {["my/shop-api", "my/side-project"].map((name, i) => (
          <p
            key={name}
            className={cn(
              "flex items-center gap-2.5 rounded-[10px] px-3.5 py-3 text-[13px] text-app-title",
              i === 0 ? "bg-app-accent/10" : "bg-canvas",
            )}
          >
            <span
              className={cn(
                "flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px]",
                i === 0 ? "border-app-accent bg-app-accent text-app-surface" : "border-app-faint",
              )}
            >
              {i === 0 && <Check size={11} strokeWidth={3} />}
            </span>
            {name}
          </p>
        ))}
      </Card>
    ),
  },
  {
    title: "머지하면 끝이에요",
    desc: "마지막 화면에서 복사한 키를 내 서비스 .env에 넣고 PR을 머지하면, 내 서비스에서 챗봇을 부를 수 있어요.",
    art: (
      <Card>
        <p className="ml-auto w-fit rounded-[14px] rounded-br-[4px] bg-app-btn px-3.5 py-2.5 text-[13px] text-white">
          제일 싼 상품이 뭐야?
        </p>
        <p className="w-fit rounded-[14px] rounded-bl-[4px] bg-canvas px-3.5 py-2.5 text-[13px] text-app-title">
          5,900원인 면 양말이에요.
        </p>
      </Card>
    ),
  },
];

const LAST = SLIDES.length - 1;
const NAV_BUTTON =
  "flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function GuideSlides() {
  const [index, setIndex] = useState(0);
  const go = (to: number) => setIndex(Math.min(LAST, Math.max(0, to)));

  return (
    <section
      aria-label="OBot 사용법"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
      className="w-full overflow-hidden rounded-[16px] bg-app-surface"
    >
      <div className="flex items-center justify-between border-b border-onboard-divider px-5 pt-6 pb-5 sm:px-7">
        <h2 className="text-lg font-bold text-app-text">이렇게 만들어요</h2>
        <p className="text-sm text-app-faint">
          {index + 1} / {SLIDES.length}
        </p>
      </div>

      {/* 모든 장을 같은 자리에 겹쳐 둔다: 넘겨도 카드 높이가 바뀌지 않는다 */}
      <div aria-live="polite" className="grid">
        {SLIDES.map((slide, i) => (
          <div
            key={slide.title}
            aria-hidden={i !== index}
            className={cn(
              "col-start-1 row-start-1 flex flex-col transition-opacity duration-300 motion-reduce:transition-none sm:flex-row",
              i === index ? "opacity-100" : "invisible opacity-0",
            )}
          >
            <div aria-hidden className="flex h-[230px] items-center justify-center bg-app-accent/10 px-5 sm:h-[300px] sm:w-1/2">
              {slide.art}
            </div>
            <div className="flex flex-col justify-center gap-3 px-5 py-6 break-keep sm:w-1/2 sm:px-8">
              <span className="flex size-8 items-center justify-center rounded-full bg-app-btn text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="text-[22px] leading-[1.4] font-bold text-app-text">{slide.title}</h3>
              <p className="text-[15px] leading-[1.7] text-app-muted">{slide.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-y-3 border-t border-onboard-divider px-3 py-4 sm:px-5">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => go(index - 1)}
          className={cn(NAV_BUTTON, "text-app-title disabled:text-app-disabled-text")}
        >
          <ArrowLeft size={16} aria-hidden />
          이전
        </button>
        <div className="flex">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.title}
              type="button"
              aria-label={`${i + 1}번째 설명 보기`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => go(i)}
              className="flex h-8 items-center px-1"
            >
              <span
                className={cn("h-2 rounded-full transition-all", i === index ? "w-5 bg-app-accent" : "w-2 bg-app-todo")}
              />
            </button>
          ))}
        </div>
        {index < LAST ? (
          <button type="button" onClick={() => go(index + 1)} className={cn(NAV_BUTTON, "bg-app-btn text-white")}>
            다음
            <ArrowRight size={16} aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            aria-label="처음부터 다시 보기"
            onClick={() => go(0)}
            className={cn(NAV_BUTTON, "text-app-title")}
          >
            <RotateCcw size={15} aria-hidden />
            다시 보기
          </button>
        )}
      </div>
    </section>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="flex w-full max-w-[290px] flex-col gap-3 rounded-[14px] bg-app-surface p-4 shadow-sm">{children}</div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs text-app-muted">{label}</p>
      <p className="rounded-[10px] bg-canvas px-3.5 py-2.5 text-[13px] text-app-title">{children}</p>
    </div>
  );
}
