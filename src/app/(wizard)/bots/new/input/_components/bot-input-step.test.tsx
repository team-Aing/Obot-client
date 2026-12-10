import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { INITIAL_BOT_DRAFT } from "../../draft";
import { BOT_WIZARD_STEPS } from "../../steps";
import { BotInputStep } from "./bot-input-step";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/bots/new/input",
}));

function renderStep() {
  return render(
    <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={INITIAL_BOT_DRAFT} autoNext={false} variant="bot">
      <BotInputStep />
    </Wizard>,
  );
}

// 봇을 먼저 만든다: 데이터를 미리 만들어 두지 않아도 이름·역할만으로 시작한다
describe("BotInputStep", () => {
  it("데이터를 고르는 칸 없이 이름 · 역할 · 말투만 묻는다", () => {
    renderStep();
    expect(screen.getByLabelText("봇 이름")).toBeInTheDocument();
    expect(screen.queryByText("답할 때 쓸 데이터와 문서")).not.toBeInTheDocument();
    expect(screen.queryByText(/데이터 만들기/)).not.toBeInTheDocument();
  });

  it("6단계 중 1단계로 시작한다", () => {
    renderStep();
    expect(screen.getByText("1 / 6")).toBeInTheDocument();
  });

  it("이름과 역할을 채우면 프롬프트 단계로 간다", () => {
    renderStep();
    const next = screen.getByRole("button", { name: /프롬프트 만들기/ });
    expect(next).toBeDisabled();
    expect(screen.getByText("이름 · 역할을 채우면 프롬프트를 만들 수 있어요")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("봇 이름"), { target: { value: "쇼핑 도우미" } });
    fireEvent.change(screen.getByLabelText("봇 역할"), { target: { value: "상품을 안내해 줘" } });
    fireEvent.click(next);
    expect(push).toHaveBeenCalledWith("/bots/new/prompt");
  });
});
