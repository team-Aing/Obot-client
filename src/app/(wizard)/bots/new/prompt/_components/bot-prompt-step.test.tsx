import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { generatePrompt, saveBot } from "@/lib/api/bot";
import { INITIAL_BOT_DRAFT } from "../../draft";
import { BOT_WIZARD_STEPS } from "../../steps";
import { BotPromptStep } from "./bot-prompt-step";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => "/bots/new/prompt",
}));
vi.mock("@/lib/api/bot", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/bot")>()),
  saveBot: vi.fn(),
  generatePrompt: vi.fn(async () => "너는 다시 만든 도우미야."),
}));

const draft = { ...INITIAL_BOT_DRAFT, name: "쇼핑 도우미", role: "상품을 안내해 줘", prompt: "너는 쇼핑 도우미야." };

// 프롬프트를 다듬은 뒤 바로 저장하지 않고, 이 봇이 쓸 문서를 넣으러 간다
describe("BotPromptStep", () => {
  it("다듬은 프롬프트를 보여 주고, 계속을 누르면 문서 업로드로 간다", () => {
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={draft} autoNext={false} variant="bot">
        <BotPromptStep />
      </Wizard>,
    );
    expect(screen.getByText("2 / 6")).toBeInTheDocument();
    expect(screen.getByLabelText("시스템 프롬프트")).toHaveValue("너는 쇼핑 도우미야.");
    expect(screen.queryByText("연결")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "문서 올리러 가기" }));
    expect(push).toHaveBeenCalledWith("/bots/new/docs");
    expect(saveBot).not.toHaveBeenCalled();
  });

  it("AI가 프롬프트를 만들지 못하면 알려 주고 다시 만들 수 있다", async () => {
    vi.mocked(generatePrompt).mockRejectedValueOnce(new Error("timeout"));
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={{ ...draft, prompt: "" }} autoNext={false}>
        <BotPromptStep />
      </Wizard>,
    );
    expect(await screen.findByRole("heading", { name: "프롬프트를 만들지 못했어요" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("AI가 응답하지 않았어요");
    expect(screen.getByRole("button", { name: "문서 올리러 가기" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "다시 만들기" }));
    await waitFor(() => expect(screen.getByLabelText("시스템 프롬프트")).toHaveValue("너는 다시 만든 도우미야."));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("AI 프롬프트 줄의 글자와 아이콘은 보라색이 아니라 거의 검은 회색이다", () => {
    const { container } = render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={draft} autoNext={false} variant="bot">
        <BotPromptStep />
      </Wizard>,
    );
    expect(container.querySelector(".text-app-purple")).toBeNull();
    expect(container.querySelector('img[src*="purple"]')).toBeNull();
    expect(screen.getByText("AI가 다듬은 시스템 프롬프트").parentElement?.className).toContain("text-app-title");
  });
});

// 이름 · 역할 없이 이 단계에 오면(주소로 바로 오거나 입력값이 비었을 때) 빈 프롬프트를 만들지 않고 입력 단계로 보낸다
describe("BotPromptStep 입력 없이 왔을 때", () => {
  it("프롬프트를 만들지 않고 입력 단계로 보낸다", () => {
    vi.mocked(generatePrompt).mockClear();
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={INITIAL_BOT_DRAFT} autoNext={false}>
        <BotPromptStep />
      </Wizard>,
    );
    expect(generatePrompt).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith("/bots/new/input");
  });
});

