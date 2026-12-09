import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BotList } from "./bot-list";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/bots",
}));

// Figma "봇 목록 · 처음 (만든 봇이 없을 때)" — RAG 는 화면에서 "데이터"라고 부른다
describe("BotList 빈 화면", () => {
  it("데이터도 봇도 없으면 데이터부터 만들라고 안내한다", () => {
    render(<BotList initialBots={[]} rags={[]} />);
    expect(screen.getByText("봇 0개 · 데이터 0개")).toBeInTheDocument();
    expect(screen.getByText(/봇은 데이터에 올린 문서로만 답해요/)).toBeInTheDocument();
    expect(screen.getByText(/데이터를 먼저 만들면, 역할만 적어서 바로 봇을 만들 수 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /데이터 먼저 만들기/ })).toBeInTheDocument();
    expect(screen.getByText("데이터 만들기")).toBeInTheDocument();
    expect(screen.queryByText(/RAG/)).not.toBeInTheDocument();
  });
});
