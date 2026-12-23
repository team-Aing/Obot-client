import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";

// 이용약관 · 개인정보 처리방침: 내용이 정해질 때까지 보여 주는 "준비 중" 화면
// 피그마 디자인이 없어 로그인 화면 카드 모양을 그대로 쓴다
// 로그인 화면에서만 들어오므로 버튼도 로그인 화면으로 돌려보낸다
export function PolicyPending({ title }: { title: string }) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />

      <div className="flex flex-1 justify-center px-4 py-12 sm:pt-[110px] sm:pb-[124px]">
        <section className="h-fit w-full max-w-[436px] rounded-[24px] border border-card-line bg-app-surface px-6 py-[47px] text-center sm:px-[39px]">
          <h1 className="text-2xl leading-[normal] font-bold text-ink">{title}</h1>
          <p className="mt-[23px] text-base leading-[1.6] text-body">
            {title} 내용을 준비하고 있어요.
            <br />
            정리되는 대로 이 페이지에 올릴게요.
          </p>
          <Link
            href="/login"
            className="mt-[38px] inline-flex h-[50px] items-center rounded-[10px] bg-inverse px-[26px] text-base font-bold text-on-inverse"
          >
            로그인으로 돌아가기
          </Link>
        </section>
      </div>
    </div>
  );
}
