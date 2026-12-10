import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BotList } from "./bot-list";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/bots",
}));

// Figma "봇 목록 · 처음 (만든 봇이 없을 때)" — 봇을 먼저 만들고, 문서는 봇을 만들면서 넣는다
describe("BotList 빈 화면", () => {
  it("봇이 없으면 데이터가 없어도 바로 봇 만들기로 보낸다", () => {
    render(<BotList initialBots={[]} rags={[]} />);
    expect(screen.getByText("봇 0개")).toBeInTheDocument();
    expect(screen.getByText(/역할을 적고 문서를 넣으면 바로 봇을 만들 수 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /첫 봇 만들기/ })).toHaveAttribute("href", "/bots/new/input");
    expect(screen.queryByText(/데이터 먼저/)).not.toBeInTheDocument();
    expect(screen.queryByText(/RAG/)).not.toBeInTheDocument();
  });

  it("만드는 순서를 봇 → 문서 → 임베딩 → PR 로 보여 준다", () => {
    render(<BotList initialBots={[]} rags={[]} />);
    const steps = screen.getAllByRole("listitem").map((li) => li.textContent?.replace(/^\d+/, ""));
    expect(steps).toEqual(["역할 적기", "프롬프트 확인", "문서 넣기", "임베딩 고르기", "PR 보내기"]);
  });
});
