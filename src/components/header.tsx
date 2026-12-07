"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";
import { Logo } from "@/components/logo";
import { logout } from "@/lib/api/user";
import type { User } from "@/lib/types";

// 나의 RAG · 봇 · 아바타(설정/로그아웃)
const NAV = [
  { href: "/rags", label: "나의 RAG" },
  { href: "/bots", label: "봇" },
];

export function Header({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4">
        <Link href="/rags" aria-label="OBot 홈">
          <Logo />
        </Link>
        <nav className="flex gap-1 text-sm">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-md px-2 py-1.5 text-muted-foreground hover:bg-muted",
                pathname.startsWith(item.href) && "font-medium text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="relative ml-auto">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="flex size-8 items-center justify-center rounded-full bg-muted text-sm font-medium"
          >
            {user.name.charAt(0).toUpperCase()}
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-40 rounded-lg border bg-popover p-1 text-sm shadow-md"
            >
              <Link
                href="/settings"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-md px-2 py-1.5 hover:bg-muted"
              >
                설정
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-muted"
              >
                로그아웃
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
