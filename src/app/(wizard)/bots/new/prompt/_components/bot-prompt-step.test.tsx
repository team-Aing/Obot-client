import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { saveBot } from "@/lib/api/bot";
import { INITIAL_BOT_DRAFT } from "../../draft";
import { BOT_WIZARD_STEPS } from "../../steps";
import { BotPromptStep } from "./bot-prompt-step";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/bots/new/prompt",
}));
vi.mock("@/lib/api/bot", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/bot")>()),
  saveBot: vi.fn(),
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
});
