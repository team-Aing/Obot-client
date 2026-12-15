import type { Metadata } from "next";
import { BrandMark } from "@/components/logo";
import Image from "next/image";
import { SiteHeader } from "@/components/layout/site-header";
import { SignupProgress } from "./_components/signup-progress";

export const metadata: Metadata = { title: "계정 만드는 중" };

// Figma "로그인 · 계정 만드는 중 (GitHub 인증 후 처음 돌아왔을 때)"
export default function SignupPage() {
  return (
    <div className="flex flex-1 flex-col bg-canvas leading-[normal]">
      <SiteHeader />

      <div className="flex flex-1 justify-center px-4 py-12 sm:pt-[110px] sm:pb-[124px]">
        <section className="h-fit w-full max-w-[437px] rounded-[24px] border border-card-line bg-app-surface px-6 pt-[47px] pb-[38px] sm:px-[39.5px]">
          <div className="flex flex-col items-center text-center">
            {/* 로그인 화면과 같이 예전 O 아이콘 자리(56px)에 오봇 가이드 큐브 마크 */}
            <BrandMark width={52} height={56} />
            <h1 className="mt-8 text-2xl font-bold text-ink">계정을 만들고 있어요</h1>
            <p className="mt-[23px] text-base text-body">GitHub 프로필로 OBot 계정을 만드는 중이에요.</p>
            <p className="mt-[9px] text-base text-body">잠시만 기다려 주세요.</p>
          </div>

          <div className="mt-[33px]">
            <SignupProgress />
          </div>

          <div className="mt-[25px] flex min-h-[78px] gap-[10.7px] rounded-[10px] bg-note px-[24.7px] pt-[20.7px] pb-4 text-[13.5px] text-body">
            <Image src="/icons/lock-body.svg" alt="" width={13.6} height={16.1} unoptimized className="shrink-0 self-start" />
            <p className="flex flex-col gap-[8.5px]">
              <span>로그인할 때는 GitHub 이름과 프로필 사진만 받아요.</span>
              <span>레포는 직접 연결한 곳에만 PR을 보내요.</span>
            </p>
          </div>

          <p className="mt-[22px] text-center text-[12.5px] text-onboard-hint">
            보통 몇 초면 끝나요. 이 창을 닫지 말아 주세요.
          </p>
        </section>
      </div>
    </div>
  );
}
