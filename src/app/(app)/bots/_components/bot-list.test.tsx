import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { sendBotPr } from "@/lib/api/bot";
import { ApiError } from "@/lib/api/client";
import { mockBots, mockRags } from "@/lib/mocks";
import { BotList } from "./bot-list";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/bots",
}));
vi.mock("@/lib/api/bot", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/bot")>()),
  sendBotPr: vi.fn(),
}));

// Figma "봇 목록 · 처음 (만든 봇이 없을 때)" — 봇을 먼저 만들고, 문서는 봇을 만들면서 넣는다
describe("BotList 빈 화면", () => {
  it("봇이 없으면 데이터가 없어도 바로 봇 만들기로 보낸다", () => {
    render(<BotList initialBots={[]} rags={[]} />);
    expect(screen.getByRole("heading", { level: 1, name: "Bot" })).toBeInTheDocument();
    expect(screen.getByText("봇 0개")).toBeInTheDocument();
    expect(screen.getByText(/역할을 적고 문서를 넣으면 바로 봇을 만들 수 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /첫 봇 만들기/ })).toHaveAttribute("href", "/bots/new/input");
    expect(screen.queryByText(/데이터 먼저/)).not.toBeInTheDocument();
    expect(screen.queryByText(/RAG/)).not.toBeInTheDocument();
  });

  it("만드는 순서를 봇 → 임베딩 → 문서 → 레포 → PR 로 실제 단계대로 보여 준다", () => {
    render(<BotList initialBots={[]} rags={[]} />);
    const steps = screen.getAllByRole("listitem").map((li) => li.textContent?.replace(/^\d+/, ""));
    expect(steps).toEqual(["역할 적기", "프롬프트 확인", "임베딩 고르기", "문서 넣기", "레포 고르기", "PR 보내기"]);
  });
});

// Next 16 은 나간 화면을 숨겨 두었다가 새 목록을 넣어 다시 보여 준다: 처음 받은 목록에 머물면 새 봇이 안 보인다
describe("BotList 다시 왔을 때", () => {
  it("서버에서 새 목록이 오면 새로 만든 봇도 보여 준다", () => {
    const { rerender } = render(<BotList initialBots={[mockBots[0]]} rags={mockRags} />);
    expect(screen.getByText(/^봇 1개/)).toBeInTheDocument();
    rerender(<BotList initialBots={[mockBots[0], mockBots[1]]} rags={mockRags} />);
    expect(screen.getByText(/^봇 2개/)).toBeInTheDocument();
    expect(screen.getByText(mockBots[1].name)).toBeInTheDocument();
  });
});

describe("BotList PR 보내기 실패", () => {
  it("공개 레포면 확인을 받고, 확인하면 공개 확인과 함께 다시 보낸다", async () => {
    vi.mocked(sendBotPr)
      .mockReset()
      .mockRejectedValueOnce(new ApiError(400, "공개 레포", "VALIDATION_ERROR", true))
      .mockResolvedValueOnce({ prNumber: 17 });
    const bot = { ...mockBots[0], status: "modified" as const };
    render(<BotList initialBots={[bot]} rags={mockRags} />);
    fireEvent.click(screen.getByRole("button", { name: "PR 보내기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "PR 보내기" }));
    const confirm = await within(dialog).findByRole("button", { name: "공개돼도 괜찮아요" });
    expect(within(dialog).getByRole("alert")).toHaveTextContent("공개 레포예요");
    expect(sendBotPr).toHaveBeenLastCalledWith(bot.id, false);
    fireEvent.click(confirm);
    expect(await screen.findByText(/PR #17을/)).toBeInTheDocument();
    expect(sendBotPr).toHaveBeenLastCalledWith(bot.id, true);
  });

  it("PR을 보내지 못하면 확인 창에서 알려 주고 다시 누를 수 있다", async () => {
    vi.mocked(sendBotPr).mockRejectedValueOnce(new Error("server down"));
    const pendingBot = { ...mockBots[0], status: "draft" as const };
    render(<BotList initialBots={[pendingBot]} rags={mockRags} />);
    fireEvent.click(screen.getByRole("button", { name: "PR 보내기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "PR 보내기" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("PR을 보내지 못했어요");
    expect(within(dialog).getByRole("button", { name: "PR 보내기" })).toBeEnabled();
  });
});
