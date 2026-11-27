import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="font-semibold">
          Obot
        </Link>
        <Link href="/login" className={buttonVariants({ size: "sm" })}>
          로그인
        </Link>
      </div>
    </header>
  );
}
