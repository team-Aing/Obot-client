import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getClaudeUsage } from "@/lib/api/admin";
import { mockAdminStats, mockClaudeUsage } from "@/lib/mocks";
import type { ClaudeUsage } from "@/lib/types";
import { AdminDashboard } from "./admin-dashboard";

// 기본은 실제(목업) 함수, 테스트마다 getClaudeUsage 만 바꾼다
vi.mock("@/lib/api/admin", async (orig) => {
  const actual = await orig<typeof import("@/lib/api/admin")>();
  return { ...actual, getClaudeUsage: vi.fn(actual.getClaudeUsage) };
});
const usageMock = vi.mocked(getClaudeUsage);

afterEach(() => usageMock.mockClear());

async function renderDashboard() {
  render(<AdminDashboard initialStats={mockAdminStats} initialUsage={mockClaudeUsage} today="2026-12-21" />);
}

// Figma "관리자" 171:1174: RAG 대신 "데이터"라고 부른다
describe("AdminDashboard", () => {
  it("현황 카드와 최근 목록 제목은 피그마대로 데이터라고 쓴다", async () => {
    await renderDashboard();
    expect(screen.getByText("데이터")).toBeInTheDocument();
    expect(screen.getByText("최근 만든 데이터")).toBeInTheDocument();
    expect(screen.queryByText(/RAG/)).not.toBeInTheDocument();
  });

  // 봇이 많아도 아래 Claude 사용량이 밀려나지 않게 목록 칸 안에서 스크롤한다 (키보드로도 스크롤되게 초점을 받는다)
  it("최근 목록은 칸 안에서 스크롤한다", async () => {
    await renderDashboard();
    for (const name of ["최근 만든 데이터", "최근 만든 봇"]) {
      const list = screen.getByRole("region", { name });
      expect(list).toHaveClass("overflow-y-auto");
      expect(list).toHaveAttribute("tabindex", "0");
    }
  });

  it("현황 아래에 Claude 사용량이 보인다", async () => {
    await renderDashboard();
    expect(screen.getByText("Claude 사용량")).toBeInTheDocument();
  });

  it("기간을 바꾸면 사용량도 그 기간으로 다시 받는다", async () => {
    await renderDashboard();
    await userEvent.click(screen.getByRole("radio", { name: "7일" }));
    expect(usageMock).toHaveBeenCalledWith("7d");
  });

  it("사용량만 실패해도 현황 기간은 바뀌고 실패 안내가 뜬다", async () => {
    usageMock.mockRejectedValueOnce(new Error("x"));
    await renderDashboard();
    await userEvent.click(screen.getByRole("radio", { name: "7일" }));
    expect(await screen.findByText("사용량을 불러오지 못했어요")).toBeInTheDocument();
    expect(screen.getByText("최근 7일 기준이에요.")).toBeInTheDocument();
  });

  it("늦게 온 이전 기간 응답은 무시한다", async () => {
    let resolve30!: (u: ClaudeUsage) => void;
    usageMock
      .mockImplementationOnce(() => new Promise((r) => (resolve30 = r)))
      .mockImplementationOnce(async () => ({ ...mockClaudeUsage, period: "7d", requests: 7 }));
    await renderDashboard();
    await userEvent.click(screen.getByRole("radio", { name: "30일" }));
    await userEvent.click(screen.getByRole("radio", { name: "7일" }));
    expect(await screen.findByText("7회")).toBeInTheDocument();
    await act(async () => resolve30({ ...mockClaudeUsage, requests: 30 }));
    expect(screen.getByText("7회")).toBeInTheDocument();
  });
});
