import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LockIcon } from "lucide-react";
import { getLoginUrl } from "@/lib/api/user";

export const metadata: Metadata = { title: "로그인" };

function GitHubIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 19 19" fill="currentColor" aria-hidden {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.5 0C4.251 0 0 4.251 0 9.5c0 4.204 2.719 7.754 6.496 9.013.475.083.653-.202.653-.451 0-.226-.012-.974-.012-1.77-2.387.44-3.004-.581-3.194-1.116-.107-.273-.57-1.116-.974-1.342-.333-.178-.808-.617-.012-.629.748-.012 1.282.689 1.461.974.855 1.437 2.22 1.033 2.766.783.083-.617.333-1.033.606-1.27-2.114-.238-4.322-1.057-4.322-4.691 0-1.033.368-1.888.973-2.553-.095-.237-.427-1.211.095-2.517 0 0 .796-.25 2.613.973a8.8 8.8 0 0 1 2.375-.32c.807 0 1.615.107 2.375.32 1.817-1.235 2.612-.973 2.612-.973.523 1.306.19 2.28.095 2.517.606.665.974 1.508.974 2.553 0 3.646-2.221 4.453-4.334 4.691.344.297.641.867.641 1.757 0 1.271-.012 2.292-.012 2.613 0 .249.178.546.653.451a9.52 9.52 0 0 0 4.686-3.466A9.5 9.5 0 0 0 19 9.5C19 4.251 14.749 0 9.5 0Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center bg-[#F4F4F6] px-4 py-12">
      <section className="w-full max-w-[436px] rounded-3xl border border-[#ECEBE6] bg-white px-6 py-12 sm:px-10">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-14 items-center justify-center rounded-xl bg-[#16161A] text-2xl font-bold text-white">
            O
          </div>

          <h1 className="mt-8 text-2xl font-bold tracking-tight text-[#16161A]">
            Obot에 오신 걸 환영해요
          </h1>
          <p className="mt-5 text-[15px] leading-7 text-[#3A3A40]">
            GitHub 계정으로 로그인하면
            <br />
            바로 데이터 챗봇을 만들 수 있어요.
          </p>
        </div>

        {/* OAuth 콜백 후 이동 경로는 /rags (lib/api/user.ts) */}
        <div className="mt-10 flex flex-col gap-[18px]">
          <a
            href={getLoginUrl("github")}
            className="flex h-14 items-center justify-center gap-2 rounded-[10px] bg-[#16161A] text-base font-semibold text-white transition-colors hover:bg-[#16161A]/85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <GitHubIcon className="size-[19px]" />
            GitHub로 계속하기
          </a>
          <a
            href={getLoginUrl("datagsm")}
            className="flex h-14 items-center justify-center gap-2 rounded-[10px] border border-black/80 bg-white text-base font-semibold text-[#1B1917] transition-colors hover:bg-[#F6F5F1] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Image src="/datagsm.png" alt="" width={17} height={17} />
            DataGSM으로 계속하기
          </a>
        </div>

        <div className="mt-12 flex gap-3 rounded-[10px] bg-[#F6F5F1] px-6 py-4 text-sm leading-[1.6] text-[#3A3A40]">
          <LockIcon className="mt-0.5 size-4 shrink-0 text-[#55555C]" />
          <p>
            OBot은 GitHub 이름과 프로필 사진만 사용해요.
            <br />
            저장소나 코드에는 접근하지 않아요.
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-[#55555C]">
          로그인하면{" "}
          <Link href="/terms" className="text-[#2F5BD8] underline underline-offset-2">
            이용약관
          </Link>
          과{" "}
          <Link href="/privacy" className="text-[#2F5BD8] underline underline-offset-2">
            개인정보 처리방침
          </Link>
          에 동의하는 것으로 봐요.
        </p>
      </section>
    </div>
  );
}
