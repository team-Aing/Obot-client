import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <section className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 py-24 text-center">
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
  );
}
