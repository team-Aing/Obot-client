import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { getMe } from "@/lib/api/user";
import { GuideSlides } from "./_components/guide-slides";

export const metadata: Metadata = { title: "가입 완료" };

// Figma "가입 완료 · 환영 (처음 가입했을 때)". 3단계 목록 자리에는 넘겨 보는 사용법을 넣었다
export default async function WelcomePage() {
  const user = await getMe();

  return (
    <div className="mx-auto flex w-full max-w-[792px] flex-col items-center gap-10 px-4 pt-12 pb-20 leading-[normal]">
      <div className="flex flex-col items-center gap-5 text-center">
        <span className="relative size-[76px]">
          <Avatar name={user.name} url={user.avatarUrl} className="size-[72px] text-[30px]" />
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

      <GuideSlides />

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
