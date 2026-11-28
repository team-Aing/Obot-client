import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function LandingPage() {
  return (
    <>
      <SiteHeader>
        <Link href="/login" className={buttonVariants({ size: "sm" })}>
          로그인
        </Link>
      </SiteHeader>
      <section className="mx-auto flex max-w-5xl flex-1 flex-col items-center gap-6 px-4 py-24 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Obot</h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          서비스 소개 문구가 들어갈 자리입니다.
        </p>
        <div className="flex gap-3">
          <Link href="/login" className={buttonVariants({ size: "lg" })}>
            시작하기
          </Link>
          <Link
            href="#features"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            더 알아보기
          </Link>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
