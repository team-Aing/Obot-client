import type { Metadata } from "next";
import { BrandMark } from "@/components/logo";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { Suspense } from "react";
import { ExpiredNotice } from "./_components/expired-notice";
import { LoginButtons } from "./_components/login-buttons";

export const metadata: Metadata = { title: "로그인" };

// Figma "로그인" 프레임 (node 6:3)
export default function LoginPage() {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />

      <div className="flex flex-1 justify-center px-4 py-12 sm:pt-[110px] sm:pb-[124px]">
        <section className="h-fit w-full max-w-[436px] rounded-[24px] border border-card-line bg-app-surface px-6 py-[47px] sm:px-[39px]">{/* Figma 여백 48·40 에서 테두리 1px 뺀 값 */}
          <div className="flex flex-col items-center text-center">
            {/* Figma "오봇 가이드" 큐브 마크 (다크는 흰 마크), 예전 아이콘 높이 56px에 맞춤 */}
            <BrandMark width={52} height={56} />


            <h1 className="mt-8 text-2xl leading-[normal] font-bold text-ink">
              OBot에 오신 걸 환영해요
            </h1>
            <p className="mt-[23px] text-base leading-[normal] text-body">
              GitHub 계정으로 로그인하면
            </p>
            <p className="mt-[9px] text-base leading-[normal] text-body">
              바로 데이터 챗봇을 만들 수 있어요.
            </p>
          </div>

          <Suspense>
            <ExpiredNotice />
          </Suspense>

          {/* OAuth 콜백 후 /signup 에서 계정을 확인한다 (lib/api/user.ts) */}
          <div className="mt-[38px]">
            <LoginButtons />
          </div>

          <div className="mt-[49px] flex min-h-[78px] gap-[10.7px] rounded-[10px] bg-note px-[24.7px] pt-[20.7px] pb-4 text-[13.5px] leading-[normal] text-body">
            <Image
              src="/icons/lock.svg"
              alt=""
              width={13.6}
              height={16.1}
              unoptimized
              className="h-[16.1px] w-[13.6px] shrink-0 self-start"
            />
            <div className="-mt-[0.7px]">
              {/* 로그인은 이름 · 프로필 사진만 받고, 레포 권한은 사용자가 GitHub App 에 연결한 레포에만 있다 */}
              <p>로그인할 때는 GitHub 이름과 프로필 사진만 받아요.</p>
              <p className="mt-[6.5px]">레포는 직접 연결한 곳에만 PR을 보내요.</p>
            </div>
          </div>

          <p className="mt-6 text-center text-[12.5px] leading-[normal] text-subtle">
            로그인하면{" "}
            <Link href="/terms" className="underline underline-offset-2">
              이용약관
            </Link>
            과{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              개인정보 처리방침
            </Link>
            에 동의하는 것으로 봐요.
          </p>
        </section>
      </div>
    </div>
  );
}
