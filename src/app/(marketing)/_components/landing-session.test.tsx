import { render, screen } from "@testing-library/react";
import { cookies } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getLoginUrl } from "@/lib/api/user";
import { LandingHeader, StartButton } from "./landing-session";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
// 관리자 링크는 서버에서 따로 받는 async 컴포넌트라 여기서는 비워 둔다 (header.test.tsx 에서 확인)
vi.mock("@/lib/api/user", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/user")>()),
  getMe: vi.fn(() => new Promise(() => {})),
}));

const login = (on: boolean) => vi.mocked(cookies).mockResolvedValue({ has: () => on } as never);

describe("메인 화면 상단바", () => {
  beforeEach(() => vi.mocked(cookies).mockReset());

  it("로그인 전에는 기능 · 시작하기만 보인다", async () => {
    login(false);
    render(<>{await LandingHeader()}</>);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(["OBot", "기능", "시작하기"]);
    expect(screen.getByRole("link", { name: "시작하기" })).toHaveAttribute("href", "/login");
  });

  it("로그인한 뒤에는 내 봇 · 내 데이터 · 설정 · 새 봇 만들기가 보이고 시작하기는 없다", async () => {
    login(true);
    render(<>{await LandingHeader()}</>);
    for (const [name, href] of [["기능", "#features"], ["내 봇", "/bots"], ["내 데이터", "/rags"], ["설정", "/settings"], [/^새 봇\s*만들기$/, "/bots/new/input"]] as const) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    }
    expect(screen.queryByRole("link", { name: "시작하기" })).not.toBeInTheDocument();
  });
});

describe("메인 화면 시작 버튼", () => {
  it("로그인 전에는 GitHub 로그인으로, 로그인한 뒤에는 새 봇 만들기로 간다", async () => {
    login(false);
    const { unmount } = render(<>{await StartButton({ icon: "/a.svg", className: "" })}</>);
    expect(screen.getByRole("link", { name: "GitHub로 시작하기" })).toHaveAttribute("href", getLoginUrl("github"));
    unmount();
    login(true);
    render(<>{await StartButton({ icon: "/a.svg", className: "" })}</>);
    expect(screen.getByRole("link", { name: "새 봇 만들기" })).toHaveAttribute("href", "/bots/new/input");
  });
});
