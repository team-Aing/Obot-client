import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { askGuide } from "@/lib/api/guide";
import { GUIDE_EXAMPLES } from "@/lib/guide";
import { GuideChat } from "./guide-chat";

vi.mock("@/lib/api/guide", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/guide")>();
  return { askGuide: vi.fn(actual.askGuide) };
});

const open = () => {
  render(<GuideChat />);
  fireEvent.click(screen.getByRole("button", { name: "OBot 도우미 열기" }));
  return screen.getByRole("textbox", { name: "질문" });
};
const ask = (input: HTMLElement, value: string) => {
  fireEvent.change(input, { target: { value } });
  fireEvent.submit(input.closest("form")!);
};

describe("GuideChat", () => {
  it("버튼을 누르기 전에는 채팅창이 없고, 열면 입력칸에 초점이 간다", () => {
    render(<GuideChat />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "OBot 도우미 열기" }));
    expect(screen.getByRole("dialog", { name: "OBot 도우미" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "질문" })).toHaveFocus();
  });

  it("질문을 입력하면 질문과 답이 차례로 보이고 입력칸이 비워진다", async () => {
    const input = open();
    ask(input, "파일 크기 제한 있어?");
    expect(screen.getByText("파일 크기 제한 있어?")).toBeInTheDocument();
    expect(await screen.findByText(/50MB/)).toBeInTheDocument();
    expect(input).toHaveValue("");
  });

  it("예시 질문을 누르면 바로 답하고 예시는 사라진다", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: GUIDE_EXAMPLES[0] }));
    expect(await screen.findByText(/Pull Request/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: GUIDE_EXAMPLES[1] })).not.toBeInTheDocument();
  });

  it("답을 기다리는 동안 점 세 개가 움직이고, 답이 오면 사라진다", async () => {
    const input = open();
    ask(input, "무료야?");
    const waiting = screen.getByText("답변 준비 중").parentElement!; // 화면에는 안 보이고 화면 낭독기만 읽는다
    expect(waiting.querySelectorAll(".animate-typing-dot")).toHaveLength(3);
    await screen.findByText(/OBot LLM은 무료/);
    expect(screen.queryByText("답변 준비 중")).not.toBeInTheDocument();
  });

  it("빈 질문은 보내지 않는다", () => {
    vi.mocked(askGuide).mockClear();
    ask(open(), "   ");
    expect(askGuide).not.toHaveBeenCalled();
  });

  it("답을 못 받으면 알려 주고 다시 물어볼 수 있다", async () => {
    vi.mocked(askGuide).mockRejectedValueOnce(new Error("down"));
    const input = open();
    ask(input, "무료야?");
    expect(await screen.findByText(/답을 가져오지 못했어요/)).toBeInTheDocument();
    ask(input, "무료야?");
    expect(await screen.findByText(/OBot LLM은 무료/)).toBeInTheDocument();
  });

  it("답을 받은 앞 대화만 다음 질문과 함께 보낸다", async () => {
    vi.mocked(askGuide).mockResolvedValueOnce("첫 답").mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce("셋째 답");
    const input = open();
    for (const [question, shown] of [["하나", "첫 답"], ["둘", /답을 가져오지 못했어요/], ["셋", "셋째 답"]] as const) {
      ask(input, question);
      await screen.findByText(shown);
    }
    expect(askGuide).toHaveBeenLastCalledWith("셋", [
      { role: "user", content: "하나" },
      { role: "assistant", content: "첫 답" },
    ]);
  });

  it("Esc 로 닫으면 버튼으로 초점이 돌아가고, 다시 열면 대화가 남아 있다", async () => {
    const input = open();
    ask(input, "무료야?");
    await screen.findByText(/OBot LLM은 무료/);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: "OBot 도우미 열기" });
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(screen.getByText("무료야?")).toBeInTheDocument();
  });
});
