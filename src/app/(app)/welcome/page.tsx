import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getMe } from "@/lib/api/user";

export const metadata: Metadata = { title: "가입 완료" };

// 봇을 먼저 만들고, 이어서 그 봇이 답할 때 쓸 문서를 넣는다
const DATA_STEPS = ["문서 올리기", "임베딩 고르기", "레포 고르기", "PR 받기"];

// Figma "가입 완료 · 환영 (처음 가입했을 때)"
export default async function WelcomePage() {
  const user = await getMe();

  return (
    <div className="mx-auto flex w-full max-w-[792px] flex-col items-center gap-10 px-4 pt-12 pb-20 leading-[normal]">
      <div className="flex flex-col items-center gap-5 text-center">
        <span className="relative size-[76px]">
          <span className="flex size-[72px] items-center justify-center rounded-full bg-set-avatar text-[30px] font-bold text-app-title">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <Image unoptimized src="/icons/badge-done.svg" alt="" width={32} height={32} className="absolute top-[47px] left-[47px]" />
        </span>
        <div className="flex flex-col gap-3">
          <h1 className="text-[40px] leading-[1.3] font-bold tracking-[-0.8px] text-app-title">{user.name}님, 반가워요!</h1>
          <p className="text-[17px] leading-[1.6] text-app-muted">
            GitHub 계정으로 가입이 끝났어요.
            <br />
            역할을 적고 데이터 파일 하나만 넣으면 바로 첫 챗봇을 만들 수 있어요.
          </p>
        </div>
      </div>

      <section className="w-full rounded-[16px] bg-app-surface">
        <div className="flex items-center justify-between border-b border-onboard-divider px-7 pt-6 pb-5">
          <h2 className="text-lg font-bold text-app-text">첫 챗봇까지 3단계</h2>
          <p className="text-sm text-app-faint">0 / 3 완료</p>
        </div>
        <ol>
          <Step n={1} now title="봇 만들기" desc="역할만 적으면 시스템 프롬프트는 AI가 다듬어요." />
          <Step n={2} title="문서 넣고 PR 받기" desc="봇이 답할 때 쓸 문서로 검색 인덱스를 만들고, 내 레포에 PR로 보내요.">
            <ol className="flex flex-wrap items-center gap-2 pt-2">
              {DATA_STEPS.map((step, i) => (
                <li key={step} className="flex items-center gap-2">
                  {i > 0 && (
                    <span className="flex size-[14px] items-center justify-center" aria-hidden>
                      <Image unoptimized src="/icons/chevron-right-sm.svg" alt="" width={4.67} height={8.17} />
                    </span>
                  )}
                  <span className="flex items-center gap-2 rounded-full bg-canvas py-2 pr-[14px] pl-[10px]">
                    <span className="flex size-5 items-center justify-center rounded-[10px] bg-app-raised text-[11px] leading-[1.4] font-bold text-app-soft-text">
                      {i + 1}
                    </span>
                    <span className="text-[13px] leading-[1.4] font-medium text-app-soft-text">{step}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Step>
          <Step n={3} title="PR 머지하고 바로 쓰기" desc="PR을 머지하면 내 서비스에서 바로 챗봇을 불러 쓸 수 있어요.">
            <p className="text-[13px] text-app-faint">예: POST /obot/bots/shopping/chat</p>
          </Step>
        </ol>
      </section>

      <div className="flex flex-col items-center gap-5">
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/bots/new/input"
            className="flex h-[50px] items-center gap-2 rounded-full bg-app-btn px-[26px] text-base leading-[1.4] font-semibold text-white"
          >
            <Image unoptimized src="/icons/plus-white.svg" alt="" width={16} height={16} className="p-[2.67px]" />첫 봇 만들기
          </Link>
          <Link
            href="/bots"
            className="flex h-[50px] items-center rounded-full border border-app-disabled bg-app-surface px-[26px] text-base font-semibold text-app-title"
          >
            나중에 할게요
          </Link>
        </div>
        <p className="flex items-center gap-1.5 text-center text-[13px] text-app-faint">
          <Image unoptimized src="/icons/lock-body.svg" alt="" width={12} height={14.5} className="shrink-0" />
          OBot은 GitHub 이름과 프로필 사진만 사용해요. PR을 받을 레포는 직접 골라서 연결해요.
        </p>
      </div>
    </div>
  );
}

function Step({
  n,
  title,
  desc,
  now,
  children,
}: {
  n: number;
  title: string;
  desc: string;
  now?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex gap-[18px] border-b border-onboard-divider px-7 py-6 last:border-b-0">
      <span
        className={
          now
            ? "flex size-8 shrink-0 items-center justify-center rounded-full bg-app-btn text-sm font-bold text-white"
            : "flex size-8 shrink-0 items-center justify-center rounded-full bg-app-icon-bg text-sm font-bold text-app-disabled-text"
        }
      >
        {n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <h3 className="text-lg leading-[1.4] font-bold text-app-text">{title}</h3>
          {now && (
            <span className="rounded-full bg-onboard-now-bg px-2 py-[3px] text-xs font-semibold text-onboard-now">지금 할 일</span>
          )}
        </div>
        <p className="text-[15px] leading-[1.6] text-app-muted">{desc}</p>
        {children}
      </div>
    </li>
  );
}
