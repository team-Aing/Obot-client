import { render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { getMe } from "@/lib/api/user";
import { AdminNavLink } from "./header";

vi.mock("@/lib/api/user", () => ({ getMe: vi.fn() }));

// async 서버 컴포넌트라 직접 불러 돌려준 화면을 그린다
async function renderAdminLink() {
  render(<>{await AdminNavLink({})}</>);
}

describe("AdminNavLink", () => {
  it("관리자면 헤더에 /admin 으로 가는 관리자 링크를 보여 준다", async () => {
    vi.mocked(getMe).mockResolvedValueOnce({ id: "u_1", name: "a", avatarUrl: "", role: "admin" });
    await renderAdminLink();
    expect(screen.getByRole("link", { name: "관리자" })).toHaveAttribute("href", "/admin");
  });

  it("일반 사용자에게는 보이지 않는다", async () => {
    vi.mocked(getMe).mockResolvedValueOnce({ id: "u_2", name: "b", avatarUrl: "", role: "user" });
    await renderAdminLink();
    expect(screen.queryByRole("link", { name: "관리자" })).not.toBeInTheDocument();
  });

  it("내 정보를 못 받아도 헤더는 그대로 그리고 링크만 숨긴다", async () => {
    vi.mocked(getMe).mockRejectedValueOnce(new Error("server down"));
    await renderAdminLink();
    expect(screen.queryByRole("link", { name: "관리자" })).not.toBeInTheDocument();
  });

  it("메인 화면에서는 세션이 만료돼도 로그인으로 보내지 않고 링크만 숨긴다", async () => {
    vi.mocked(getMe).mockImplementationOnce(async () => redirect("/login?expired"));
    expect(await AdminNavLink({ stay: true })).toBeNull();
  });

  it("메인 화면이어도 정지된 계정이면 정지 안내로 보낸다 (로그인하면 메인으로 온다)", async () => {
    vi.mocked(getMe).mockImplementationOnce(async () => redirect("/suspended"));
    await expect(AdminNavLink({ stay: true })).rejects.toMatchObject({ digest: expect.stringContaining("/suspended") });
  });

  it("세션 만료로 로그인 화면에 보내는 redirect 는 삼키지 않는다", async () => {
    vi.mocked(getMe).mockImplementationOnce(async () => redirect("/login?expired"));
    await expect(AdminNavLink({})).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });
  });
});
