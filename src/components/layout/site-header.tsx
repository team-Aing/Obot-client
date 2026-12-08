import Link from "next/link";
import { Logo } from "@/components/logo";

// Figma "Nav": 높이 80, 좌우 120, 오른쪽 액션은 화면마다 다르게 넣는다
export function SiteHeader({
  href = "/",
  children,
}: {
  href?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b border-nav-line">
      <div className="mx-auto flex h-[79px] max-w-[1440px] items-center justify-between px-4 sm:px-10 lg:px-[120px]">
        <Link href={href} aria-label="Obot 홈">
          <Logo />
        </Link>
        {children}
      </div>
    </header>
  );
}
