import Image from "next/image";
import { SiteHeader } from "@/components/layout/site-header";
import { SUSPENDED_LOGOUT_URL } from "@/lib/session";

// 정지된 계정 안내. 피그마에 없어 로그인 화면 카드 모양을 그대로 쓴다
// 정지된 채로는 다른 화면을 열 수 없으므로 나가는 길은 로그아웃뿐이다
export function SuspendedView({ message }: { message: string }) {
  return (
    <main className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      <div className="flex flex-1 justify-center px-4 py-12 sm:pt-[110px] sm:pb-[124px]">
        <section className="h-fit w-full break-keep max-w-[436px] rounded-[24px] border border-card-line bg-app-surface px-6 py-[47px] sm:px-[39px]">
          <div className="flex flex-col items-center text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-app-danger-soft">
              <Image unoptimized src="/icons/alert-circle.svg" alt="" width={25} height={25} />
            </span>
            <h1 className="mt-7 text-2xl leading-[1.35] font-bold text-ink">해당 계정은 정지되었습니다</h1>
            <p className="mt-3 text-base leading-[1.6] text-body">지금은 이 계정으로 OBot을 쓸 수 없어요.</p>
          </div>

          <div className="mt-8 rounded-[10px] bg-app-danger-soft px-5 py-4">
            <p className="text-[13px] leading-[1.5] font-semibold text-app-danger-text">정지 이유</p>
            <p className="mt-1 text-[15px] leading-[1.6] whitespace-pre-line text-ink wrap-anywhere">{message}</p>
          </div>

          <ul className="mt-3 flex list-disc flex-col gap-1.5 rounded-[10px] bg-note py-4 pr-5 pl-9 text-[13.5px] leading-[1.6] text-body">
            <li>OBot 키를 쓰는 봇도 멈춰요.</li>
            <li>봇과 데이터는 지워지지 않아요. 정지가 풀리면 그대로 다시 쓸 수 있어요.</li>
          </ul>

          <form action={SUSPENDED_LOGOUT_URL} method="post" className="mt-8">
            <button type="submit" className="h-[52px] w-full rounded-[10px] bg-app-btn text-[15px] font-semibold text-white">
              로그아웃
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
