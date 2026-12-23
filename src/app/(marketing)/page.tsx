import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import { GuideChat } from "@/components/guide-chat";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";
import { LandingHeader, LoginStartButton, StartButton } from "./_components/landing-session";
import { PinnedCards } from "./_components/pinned-cards";
import { PrCard } from "./_components/pr-card";
import { Reveal } from "./_components/reveal";

// Figma "메인(로그인전)" 프레임 (node 4:97). 로그인한 뒤에도 열리고, 상단바와 시작 버튼만 바뀐다

// Figma Mono/S: 단계 번호에만 쓴다
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], weight: "400" });

export const metadata: Metadata = { alternates: { canonical: "/" } };

// 구글 검색 결과에 주소 대신 "OBot"이라는 사이트 이름이 나오게 한다
const SITE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "OBot",
  alternateName: "오봇",
  url: `${SITE_URL}/`,
  description: SITE_DESCRIPTION,
});

const FEATURES = [
  {
    icon: "/landing/rows.svg",
    title: "항목 단위로 정리",
    body: "상품 하나, 고객 하나처럼 데이터 한 건을 통째로 보관해서 정보가 중간에 끊기지 않아요.",
  },
  {
    icon: "/landing/search.svg",
    title: "똑똑한 검색",
    body: "단어가 똑같은 것도, 뜻이 비슷한 것도 함께 찾아서 더 알맞은 근거를 골라요.",
  },
  {
    icon: "/landing/chart.svg",
    title: "계산 질문도 정확하게",
    body: "“제일 비싼 건?”, “평균은?” 같은 질문은 추측하지 않고 전체 데이터를 계산해서 답해요.",
  },
  {
    icon: "/landing/sparkles.svg",
    title: "원하는 AI 선택",
    body: "Claude, GPT 중에서 골라 쓸 수 있어요.",
  },
];

const STEPS = [
  {
    no: "01",
    title: "GitHub 레포 연결",
    body: "GitHub 계정으로 바로 시작해요. 따로 회원가입할 필요가 없어요.",
  },
  {
    no: "02",
    title: "데이터 파일 올리기",
    body: "JSON, JSONL, CSV 파일을 끌어다 놓으면 OBot이 알아서 정리해요.",
  },
  {
    no: "03",
    title: "PR 받고 머지",
    body: "궁금한 걸 물어보면 파일에서 찾은 근거와 함께 답해 줘요.",
  },
];

const FOCUS_RING =
  "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_JSON_LD }} />
      <Suspense fallback={<SiteHeader />}>
        <LandingHeader />
      </Suspense>

      {/* Hero */}
      <section className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-16 px-4 pt-24 pb-[88px] sm:px-10 lg:px-20 xl:min-h-[851px] xl:flex-row xl:items-center xl:justify-between">
        <div className="flex w-full max-w-[560px] flex-col items-start gap-6">
          <p className="w-fit rounded-full bg-mint-soft px-3 py-1.5 text-sm leading-[1.4] font-semibold text-mint">
            파일 하나로 만드는 데이터 챗봇
          </p>
          <h1 className="text-[48px] leading-[1.2] font-black tracking-[-1.2px] text-fg-1">
            데이터 파일 하나로,
            <br />
            레포에 챗봇을.
          </h1>
          <div className="flex w-full flex-col items-start gap-9">
            <p className="max-w-[520px] text-lg leading-[1.7] text-fg-2">
              FastAPI 프로젝트에 맞춰 챗봇을 구성하고, PR 생성까지 한 번에.
            </p>
            <div className="flex flex-wrap gap-3">
              <Start icon="/landing/git-branch-white.svg" className={`flex items-center gap-2 rounded-[10px] bg-brand px-6 py-4 text-base leading-[1.3] font-bold text-on-inverse transition-colors hover:bg-brand/85 ${FOCUS_RING}`} />
              <a
                href="#how"
                className={`flex items-center rounded-[10px] border border-line bg-app-surface px-6 py-4 text-base leading-[1.3] font-bold text-fg-1 transition-colors hover:bg-tile ${FOCUS_RING}`}
              >
                어떻게 작동하나요?
              </a>
            </div>
          </div>
        </div>
        {/* 첫 화면은 JS 없이도 바로 보이도록 Reveal을 쓰지 않는다 */}
        <div className="hidden xl:block">
          <PrCard />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-app-surface">
        <PinnedCards
          containerClassName="mx-auto w-full max-w-[1440px] px-4 sm:px-10 lg:pr-[120px] lg:pl-20"
          staticClassName="flex flex-col gap-12 py-24 lg:pt-[287px] lg:pb-[288px]"
          gridClassName="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 [&>*]:h-full"
          heading={
            <SectionHeading
              title="왜 OBot인가요?"
              description="챗봇을 만들 때마다 반복하던 준비 작업을 OBot이 대신해요."
            />
          }
          cards={FEATURES.map((f) => (
            <div key={f.title} className="flex h-full flex-col gap-5 rounded-[14px] bg-tile p-7">
              <Image src={f.icon} alt="" width={24} height={24} unoptimized />
              <div className="flex flex-col gap-2.5">
                <h3 className="text-xl leading-[1.4] font-bold tracking-[-0.2px] text-fg-1">
                  {f.title}
                </h3>
                <p className="text-[15px] leading-[1.7] text-fg-2">{f.body}</p>
              </div>
            </div>
          ))}
          slides={FEATURES.map((f, i) => (
            <Slide key={f.title} index={i} total={FEATURES.length} className="bg-tile">
              <Image src={f.icon} alt="" width={36} height={36} unoptimized className="size-9" />
              <h3 className="mt-8 text-[30px] leading-[1.35] font-bold tracking-[-0.3px] text-fg-1">
                {f.title}
              </h3>
              <p className="mt-4 text-[17px] leading-[1.7] text-fg-2">{f.body}</p>
            </Slide>
          ))}
        />
      </section>

      {/* How it works */}
      <section id="how">
        <PinnedCards
          containerClassName="mx-auto w-full max-w-[1440px] px-4 sm:px-10 lg:px-[120px]"
          staticClassName="flex flex-col gap-12 pt-[104px] pb-[21px]"
          gridClassName="grid gap-6 md:grid-cols-3"
          heading={
            <SectionHeading
              title="세 단계면 충분해요"
              description="오픈북 시험처럼, AI가 내 자료를 펼쳐 놓고 답해요."
            />
          }
          cards={STEPS.map((s) => (
            <div key={s.no} className="flex flex-col gap-4 border-t-2 border-inverse pt-6">
              <span className={`${jetbrainsMono.className} text-[13px] leading-[1.4] text-fg-3`}>
                {s.no}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-[22px] leading-[1.4] font-bold tracking-[-0.22px] text-fg-1">
                  {s.title}
                </h3>
                <p className="text-[15px] leading-[1.7] text-fg-2">{s.body}</p>
              </div>
            </div>
          ))}
          slides={STEPS.map((s, i) => (
            <Slide key={s.no} index={i} total={STEPS.length} className="border-t-4 border-inverse bg-app-surface">
              <h3 className="text-[30px] leading-[1.35] font-bold tracking-[-0.3px] text-fg-1">
                {s.title}
              </h3>
              <p className="mt-4 text-[17px] leading-[1.7] text-fg-2">{s.body}</p>
            </Slide>
          ))}
        />
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-[1440px] px-4 py-24 sm:px-10 lg:px-[120px] lg:pb-[118px]">
        <Reveal className="flex flex-col items-start gap-8 rounded-[20px] bg-inverse px-12 py-14 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2.5">
            <h2 className="text-[34px] leading-[1.3] font-black tracking-[-0.68px] text-on-inverse">
              지금 내 데이터로 챗봇을 만들어 보세요
            </h2>
            <p className="text-lg leading-[1.7] text-fg-on-inverse-muted">
              파일 하나만 있으면 바로 시작할 수 있어요.
            </p>
          </div>
          <Start icon="/landing/git-branch.svg" className={`flex shrink-0 items-center gap-2 rounded-[10px] bg-app-surface px-6 py-4 text-base leading-[1.3] font-bold text-fg-1 transition-colors hover:bg-tile ${FOCUS_RING}`} />
        </Reveal>
      </section>

      <SiteFooter />
      <GuideChat />
    </div>
  );
}

// 로그인 여부를 알기 전에는 로그인 전 버튼을 둔다: JS 없이도 첫 화면이 바로 보이게
function Start(props: { icon: string; className: string }) {
  return (
    <Suspense fallback={<LoginStartButton {...props} />}>
      <StartButton {...props} />
    </Suspense>
  );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[38px] leading-[1.3] font-black tracking-[-0.76px] text-fg-1">{title}</h2>
      <p className="text-lg leading-[1.7] text-fg-2">{description}</p>
    </div>
  );
}

// 고정 스크롤에서 하나씩 넘기는 큰 카드 (Figma에 없는 상태라 기존 카드 스타일을 키워서 만듦)
function Slide({
  index,
  total,
  className,
  children,
}: {
  index: number;
  total: number;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`relative flex min-h-[340px] w-[560px] flex-col rounded-[20px] p-12 ${className}`}>
      <span
        className={`${jetbrainsMono.className} absolute top-12 right-12 text-[13px] leading-[1.4] text-fg-3`}
      >
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
      {children}
    </div>
  );
}
