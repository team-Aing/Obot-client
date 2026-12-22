import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { generatePrompt, saveBot } from "@/lib/api/bot";
import { startRag } from "@/lib/api/rag";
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
vi.mock("@/lib/api/rag", () => ({ startRag: vi.fn(async () => ({ ragId: "rag_1" })) }));

const draft = { ...INITIAL_BOT_DRAFT, name: "쇼핑 도우미", role: "상품을 안내해 줘", prompt: "너는 쇼핑 도우미야." };

// 프롬프트를 다듬은 뒤 바로 저장하지 않고, 이 봇이 쓸 문서를 넣으러 간다
describe("BotPromptStep", () => {
  it("다듬은 프롬프트를 보여 주고, 계속을 누르면 임베딩 선택으로 간다", () => {
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={draft} autoNext={false} variant="bot">
        <BotPromptStep />
      </Wizard>,
    );
    expect(screen.getByText("2 / 6")).toBeInTheDocument();
    expect(screen.getByLabelText("시스템 프롬프트")).toHaveValue("너는 쇼핑 도우미야.");
    expect(screen.queryByText("연결")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "임베딩 고르러 가기" }));
    expect(push).toHaveBeenCalledWith("/bots/new/embedding");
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
    expect(screen.getByRole("button", { name: "임베딩 고르러 가기" })).toBeDisabled();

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

// 백엔드는 rag_id 없이는 프롬프트를 만들지 않는다(400): 문서를 넣기 전이라도 RAG draft 를 먼저 만든다
describe("BotPromptStep 이 RAG 를 먼저 만들기", () => {
  beforeEach(() => {
    vi.mocked(generatePrompt).mockClear();
    vi.mocked(startRag).mockClear();
  });

  function renderStep(patch: Partial<typeof draft>) {
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={{ ...draft, prompt: "", ...patch }} autoNext={false}>
        <BotPromptStep />
      </Wizard>,
    );
  }

  it("RAG 가 없으면 만들고 그 id 로 프롬프트를 요청한다", async () => {
    renderStep({});
    await screen.findByLabelText("시스템 프롬프트");
    expect(startRag).toHaveBeenCalledWith("obot");
    expect(generatePrompt).toHaveBeenCalledWith(expect.objectContaining({ ragId: "rag_1", documentIds: [] }));
  });

  it("프롬프트만 실패해서 다시 만들 때는 앞서 만든 RAG 를 쓴다", async () => {
    vi.mocked(generatePrompt).mockRejectedValueOnce(new Error("timeout"));
    renderStep({});
    await screen.findByRole("heading", { name: "프롬프트를 만들지 못했어요" });
    fireEvent.click(screen.getByRole("button", { name: "다시 만들기" }));
    await screen.findByLabelText("시스템 프롬프트");
    expect(startRag).toHaveBeenCalledTimes(1);
  });

  it("문서를 올린 뒤 돌아왔으면 그 RAG 와 올린 문서로 요청한다", async () => {
    const doc = { name: "상품", fileName: "a.csv", ext: "csv", recordCount: 1, fieldCount: 1, progress: 1 };
    renderStep({
      ragId: "rag_7",
      documents: [
        { ...doc, id: "1", status: "ready", serverId: "doc_1" },
        { ...doc, id: "2", status: "error" }, // 올리지 못한 문서는 서버에 id 가 없다
      ],
    });
    await screen.findByLabelText("시스템 프롬프트");
    expect(startRag).not.toHaveBeenCalled();
    expect(generatePrompt).toHaveBeenCalledWith(expect.objectContaining({ ragId: "rag_7", documentIds: ["doc_1"] }));
  });
});

describe("BotPromptStep 봇 이름 고치기", () => {
  function renderStep(patch: Partial<typeof draft> & { promptName?: string } = {}) {
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={{ ...draft, ...patch }} autoNext={false}>
        <BotPromptStep />
      </Wizard>,
    );
  }
  const rename = (value: string) => fireEvent.change(screen.getByLabelText("봇 이름"), { target: { value } });

  it("이름을 고쳐도 다듬은 프롬프트는 그대로 두고, 다시 만들면 새 이름으로 요청한다", async () => {
    vi.mocked(generatePrompt).mockClear();
    renderStep();
    rename("카봇");
    expect(screen.getByLabelText("봇 이름")).toHaveValue("카봇");
    expect(screen.getByLabelText("시스템 프롬프트")).toHaveValue("너는 쇼핑 도우미야.");
    expect(generatePrompt).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "다시 만들기" }));
    expect(screen.queryByLabelText("봇 이름")).not.toBeInTheDocument(); // 만드는 중에는 못 고친다
    await screen.findByLabelText("시스템 프롬프트");
    expect(generatePrompt).toHaveBeenCalledWith(expect.objectContaining({ name: "카봇" }));
  });

  it("이름을 비우면 다음으로 가거나 다시 만들 수 없고, 입력 단계로 튕기지도 않는다", () => {
    replace.mockClear();
    renderStep();
    rename(" ");
    expect(screen.getByRole("button", { name: "임베딩 고르러 가기" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "다시 만들기" })).toBeDisabled();
    expect(screen.getByText("봇 이름을 적어 주세요")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("프롬프트에 옛 이름이 남아 있으면 알려 주고, 프롬프트에서 고치면 사라진다", () => {
    renderStep({ promptName: "쇼핑 도우미" });
    expect(screen.queryByText(/이전 이름/)).not.toBeInTheDocument();
    rename("카봇");
    expect(screen.getByText(/이전 이름 '쇼핑 도우미'/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("시스템 프롬프트"), { target: { value: "너는 카봇이야." } });
    expect(screen.queryByText(/이전 이름/)).not.toBeInTheDocument();
  });
});
