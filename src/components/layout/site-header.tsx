import Link from "next/link";
import { Logo } from "@/components/logo";

// Figma "Nav": 높이 80, 좌우 120, 오른쪽 액션은 화면마다 다르게 넣는다
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-nav-line px-4 sm:px-10 lg:px-[120px]">
      <Link href="/" aria-label="Obot 홈">
        <Logo />
      </Link>
      {children}
    </header>
  );
}
