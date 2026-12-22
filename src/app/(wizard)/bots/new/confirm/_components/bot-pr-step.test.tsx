import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createBot } from "@/lib/api/bot";
import { Wizard } from "@/components/wizard";
import { getRagEmbedKey, getRagLlmKey, issueRagLlmKey } from "@/lib/api/rag";
import { INITIAL_BOT_DRAFT } from "../../draft";
import { BOT_WIZARD_STEPS } from "../../steps";
import { BotPrStep } from "./bot-pr-step";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/bots/new/confirm",
}));
vi.mock("@/lib/api/bot", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/bot")>()),
  createBot: vi.fn(() => new Promise(() => {})), // 끝나지 않는 PR 생성: 시작했는지만 본다
}));
vi.mock("@/lib/api/rag", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/rag")>()),
  getRagEmbedKey: vi.fn(async () => ({ key: "obk_live_new", masked: "obk_live_••••" })),
  getRagLlmKey: vi.fn(async () => null),
  issueRagLlmKey: vi.fn(async () => ({ key: "obk_llm_new", masked: "obk_llm_••••" })),
}));

describe("BotPrStep 임베딩 키", () => {
  it("OBot 임베딩 키를 받지 못하면 알려 주고 다시 받을 수 있다", async () => {
    vi.mocked(getRagEmbedKey).mockRejectedValueOnce(new Error("server down"));
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={{ ...INITIAL_BOT_DRAFT, ragId: "rag_1" }} autoNext={false}>
        <BotPrStep />
      </Wizard>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("OBot 임베딩 키를 받지 못했어요");
    fireEvent.click(screen.getByRole("button", { name: "OBOT_EMBED_KEY 다시 받기" }));
    expect(await screen.findByText("obk_live_••••")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

// 서버는 공개 레포에 confirm_public 없이 PR 을 보내면 400 으로 거절한다 (명세서 F-06)
describe("BotPrStep 공개 레포", () => {
  const draft = { ...INITIAL_BOT_DRAFT, ragId: "rag_1", repo: "lkw-k/open", newBranch: "obot/bow", repoPrivate: false };
  const renderStep = (d: object) =>
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={d as typeof draft} autoNext={false}>
        <BotPrStep />
      </Wizard>,
    );

  it("공개 레포면 PR 전에 확인을 받고, 확인하면 confirmPublic 을 보낸다", async () => {
    vi.mocked(createBot).mockClear();
    renderStep(draft);
    fireEvent.click(screen.getByRole("button", { name: "PR 생성" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("공개 레포예요");
    expect(createBot).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "공개돼도 괜찮아요" }));
    await vi.waitFor(() => expect(createBot).toHaveBeenCalled());
    expect(vi.mocked(createBot).mock.calls[0][0]).toMatchObject({ confirmPublic: true });
  });

  it("공개 여부를 모르면(옛 초안) 공개로 보고 묻고, 취소하면 만들지 않는다", async () => {
    vi.mocked(createBot).mockClear();
    renderStep({ ...draft, repoPrivate: undefined });
    fireEvent.click(screen.getByRole("button", { name: "PR 생성" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(createBot).not.toHaveBeenCalled();
  });

  it("비공개 레포는 묻지 않고 바로 만든다", async () => {
    vi.mocked(createBot).mockClear();
    renderStep({ ...draft, repoPrivate: true });
    fireEvent.click(screen.getByRole("button", { name: "PR 생성" }));
    await vi.waitFor(() => expect(createBot).toHaveBeenCalled());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("BotPrStep 내 임베딩 API", () => {
  it("챗봇이 읽는 주소 · 키 · 모델 이름을 보여 주고 전체 복사에 넣는다", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={{ ...INITIAL_BOT_DRAFT, ragId: "rag_1", embedding: "user" as const }} autoNext={false}>
        <BotPrStep />
      </Wizard>,
    );
    for (const name of ["EMBED_BASE_URL", "EMBED_API_KEY", "EMBED_MODEL"]) expect(await screen.findByText(name)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "전체 복사" }));
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).toMatch(/^EMBED_BASE_URL=\nEMBED_API_KEY=\nEMBED_MODEL=\n\n/);
    expect(writeText.mock.calls[0][0]).not.toContain("OBOT_EMBED_KEY");
  });
});

describe("BotPrStep OBot LLM 키", () => {
  const renderStep = (extra: object = {}) =>
    render(
      <Wizard
        title="봇 만들기"
        steps={BOT_WIZARD_STEPS}
        cancelHref="/bots"
        initialDraft={{ ...INITIAL_BOT_DRAFT, ragId: "rag_1", ...extra }}
        autoNext={false}
      >
        <BotPrStep />
      </Wizard>,
    );
  const reset = () => {
    vi.mocked(issueRagLlmKey).mockClear();
    vi.mocked(getRagLlmKey).mockClear();
  };

  it("발급을 누르면 키를 받아 가린 값을 보여 준다", async () => {
    reset();
    renderStep();
    fireEvent.click(await screen.findByRole("button", { name: "무료 발급" }));
    expect(await screen.findByText("obk_llm_••••")).toBeInTheDocument();
    expect(issueRagLlmKey).toHaveBeenCalledExactlyOnceWith("rag_1");
  });

  it("받은 키는 .env 전체 복사에 들어간다", async () => {
    reset();
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderStep();
    fireEvent.click(await screen.findByRole("button", { name: "무료 발급" }));
    await screen.findByText("obk_llm_••••");
    fireEvent.click(screen.getByRole("button", { name: "전체 복사" }));
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).toContain("OBOT_LLM_KEY=obk_llm_new");
    expect(writeText.mock.calls[0][0]).toMatch(/^GEMINI_API_KEY=$/m);
  });

  it("이미 받은 키가 있으면 버튼 없이 값부터 보여 준다", async () => {
    reset();
    vi.mocked(getRagLlmKey).mockResolvedValueOnce({ key: "obk_llm_old", masked: "obk_llm_old••" });
    renderStep();
    expect(await screen.findByText("obk_llm_old••")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "무료 발급" })).not.toBeInTheDocument();
  });

  it("이미 받은 키 조회가 실패해도 오류 없이 발급 버튼을 보여 준다", async () => {
    reset();
    vi.mocked(getRagLlmKey).mockRejectedValueOnce(new Error("server down"));
    renderStep({ embedding: "custom" });
    expect(await screen.findByRole("button", { name: "무료 발급" })).toBeInTheDocument();
    await vi.waitFor(() => expect(getRagLlmKey).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("발급에 실패하면 알려 주고 다시 받을 수 있다", async () => {
    reset();
    vi.mocked(issueRagLlmKey).mockRejectedValueOnce(new Error("server down"));
    renderStep({ embedding: "custom" });
    fireEvent.click(await screen.findByRole("button", { name: "무료 발급" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("OBot LLM 키를 받지 못했어요");
    fireEvent.click(screen.getByRole("button", { name: "OBOT_LLM_KEY 다시 받기" }));
    expect(await screen.findByText("obk_llm_••••")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("발급이 실패한 뒤 늦게 온 조회가 키를 주면 실패 문구를 지운다", async () => {
    reset();
    let resolveLookup: (v: { key: string; masked: string }) => void = () => {};
    vi.mocked(getRagLlmKey).mockReturnValueOnce(new Promise((r) => (resolveLookup = r)));
    vi.mocked(issueRagLlmKey).mockRejectedValueOnce(new Error("network"));
    renderStep({ embedding: "custom" });
    fireEvent.click(await screen.findByRole("button", { name: "무료 발급" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("OBot LLM 키를 받지 못했어요");
    resolveLookup({ key: "obk_llm_old", masked: "obk_llm_old••" });
    expect(await screen.findByText("obk_llm_old••")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("발급을 빠르게 두 번 눌러도 한 번만 요청한다", async () => {
    reset();
    renderStep();
    const button = await screen.findByRole("button", { name: "무료 발급" });
    fireEvent.click(button);
    fireEvent.click(button);
    await screen.findByText("obk_llm_••••");
    expect(issueRagLlmKey).toHaveBeenCalledOnce();
  });

  it("RAG id 가 없으면 발급 버튼이 없다", async () => {
    reset();
    renderStep({ ragId: "" });
    expect(await screen.findByText("OBOT_LLM_KEY")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "무료 발급" })).not.toBeInTheDocument();
  });
});
