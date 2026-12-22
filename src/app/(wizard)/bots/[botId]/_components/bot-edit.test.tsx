import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { deleteBot, generatePrompt, saveBot } from "@/lib/api/bot";
import { mockBots, mockRags } from "@/lib/mocks";
import { BotEdit } from "./bot-edit";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock("@/lib/api/bot", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/bot")>()),
  generatePrompt: vi.fn(),
  saveBot: vi.fn(),
  deleteBot: vi.fn(),
}));

const bot = mockBots[0];
const fail = () => Promise.reject(new Error("server down"));

// 서버나 AI가 실패해도 화면이 멈추지 않고, 무엇이 안 됐는지 알려 준다
describe("BotEdit 실패", () => {
  it("프롬프트를 다시 만들지 못하면 지금 프롬프트를 그대로 두고 알려 준다", async () => {
    vi.mocked(generatePrompt).mockImplementationOnce(fail);
    render(<BotEdit bot={bot} rags={mockRags} isLastBot />);
    fireEvent.click(screen.getByRole("button", { name: "프롬프트 다시 만들기" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("프롬프트를 다시 만들지 못했어요");
    expect(screen.getByText(bot.prompt.split("\n")[0])).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "프롬프트 다시 만들기" })).toBeEnabled();
  });

  it("저장하지 못하면 알려 주고 다시 누를 수 있다", async () => {
    vi.mocked(saveBot).mockImplementationOnce(fail);
    render(<BotEdit bot={bot} rags={mockRags} isLastBot />);
    fireEvent.click(screen.getByRole("button", { name: "변경사항 저장" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("저장하지 못했어요");
    expect(screen.getByRole("button", { name: "변경사항 저장" })).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
  });

  it("삭제하지 못하면 확인 창에서 알려 준다", async () => {
    vi.mocked(deleteBot).mockImplementationOnce(fail);
    render(<BotEdit bot={bot} rags={mockRags} isLastBot />);
    fireEvent.click(screen.getByRole("button", { name: "이 봇 삭제" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제하기" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("삭제하지 못했어요");
    expect(within(dialog).getByRole("button", { name: "삭제하기" })).toBeEnabled();
  });
});

describe("BotEdit 삭제 안내", () => {
  it.each([
    [true, "OBot 키도 함께 지워지고 되돌릴 수 없어요"],
    [false, "데이터는 다른 봇이 쓰고 있어서 남아요"],
  ])("마지막 봇인지(%s)에 따라 데이터가 어떻게 되는지 알려 준다", async (isLastBot, text) => {
    render(<BotEdit bot={bot} rags={mockRags} isLastBot={isLastBot} />);
    fireEvent.click(screen.getByRole("button", { name: "이 봇 삭제" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent(text);
  });
});

describe("BotEdit 취소", () => {
  it("고친 게 없으면 확인 없이 봇 목록으로 간다", () => {
    render(<BotEdit bot={bot} rags={mockRags} isLastBot />);
    fireEvent.click(screen.getByRole("link", { name: "취소" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("저장 안 한 수정이 있으면 버릴지 묻는다", async () => {
    push.mockClear();
    render(<BotEdit bot={bot} rags={mockRags} isLastBot />);
    fireEvent.change(screen.getByRole("textbox", { name: "봇 이름" }), { target: { value: "새 이름" } });
    fireEvent.click(screen.getByRole("link", { name: "취소" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("수정한 내용을 버릴까요?");
    fireEvent.click(within(dialog).getByRole("button", { name: "버리고 나가기" }));
    expect(push).toHaveBeenCalledWith("/bots");
  });
});

describe("BotEdit 변경 감지", () => {
  it("문서를 껐다 다시 켜서 순서만 바뀌면 묻지 않는다", () => {
    render(<BotEdit bot={bot} rags={mockRags} isLastBot />);
    const first = screen.getByRole("button", { name: /상품 목록/ });
    fireEvent.click(first);
    fireEvent.click(first);
    fireEvent.click(screen.getByRole("link", { name: "취소" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
