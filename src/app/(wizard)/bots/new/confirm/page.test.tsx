import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createBot } from "@/lib/api/bot";
import { Wizard } from "@/components/wizard";
import { getRagEmbedKey } from "@/lib/api/rag";
import { INITIAL_BOT_DRAFT } from "../draft";
import { BOT_WIZARD_STEPS } from "../steps";
import BotPrStep from "./page";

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
    fireEvent.click(screen.getByRole("button", { name: "다시 받기" }));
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
