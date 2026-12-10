import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import BotEmbeddingStep from "./page";

const draft = { embedding: "custom" };
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/wizard", () => ({ useWizardDraft: () => ({ draft, setDraft: vi.fn() }) }));

// Figma "임베딩" (338:654): 유료를 골라도 API 종류를 묻지 않는다
describe("BotEmbeddingStep", () => {
  it("유료를 골라도 '어떤 API를 쓰나요?'를 보여주지 않는다", () => {
    render(<BotEmbeddingStep />);
    expect(screen.queryByText("어떤 API를 쓰나요?")).not.toBeInTheDocument();
  });

  it("유료를 고르면 바로 '내 API로 계속'을 누를 수 있다", () => {
    render(<BotEmbeddingStep />);
    expect(screen.getByRole("button", { name: "내 API로 계속" })).toBeEnabled();
  });

  it("유료 칸은 개인 키를 그대로 쓴다고 안내하고, Ollama 얘기는 없다", () => {
    render(<BotEmbeddingStep />);
    expect(screen.getByText("개인이 가지고 있는 키를 그대로 써요")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/ollama/i);
  });

  it("답변도 무료로 쓰려면 OBot LLM 을 고르면 된다고 알려 준다", () => {
    render(<BotEmbeddingStep />);
    expect(screen.getByText(/OBot LLM을 고르면 답변도 무료로/)).toBeInTheDocument();
  });

  it("봇 만들기에서 문서 다음 단계라, 계속을 누르면 레포 선택으로 간다", () => {
    render(<BotEmbeddingStep />);
    fireEvent.click(screen.getByRole("button", { name: "내 API로 계속" }));
    expect(push).toHaveBeenCalledWith("/bots/new/repo");
  });
});
