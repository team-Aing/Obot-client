"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

const MENU = [
  { href: "/admin", label: "현황" },
  { href: "/admin/users", label: "사용자" },
  { href: "/admin/contents", label: "봇 · 데이터" },
  { href: "/admin/keys", label: "키" },
  { href: "/admin/failures", label: "실패 기록" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="관리자 메뉴" className="flex shrink-0 gap-1 overflow-x-auto border-b border-admin-nav-line px-2 sm:px-[21.5px]">
      {MENU.map(({ href, label }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-[46px] shrink-0 items-center border-b-2 px-2.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-app-accent focus-visible:ring-inset",
              current ? "border-app-accent font-bold text-app-text" : "border-transparent text-app-muted",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
