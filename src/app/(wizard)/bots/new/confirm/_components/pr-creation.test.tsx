import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { createBot } from "@/lib/api/bot";
import { INITIAL_BOT_DRAFT } from "../../draft";
import { BOT_WIZARD_STEPS } from "../../steps";
import { PrCreation } from "./pr-creation";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/bots/new/confirm",
}));
vi.mock("@/lib/api/bot", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/bot")>()),
  createBot: vi.fn(),
}));

const draft = {
  ...INITIAL_BOT_DRAFT,
  name: "반품 도우미",
  role: "반품 안내",
  prompt: "너는 반품 도우미야.",
  ragName: "반품",
  repo: "acme/shop-api",
  newBranch: "obot/banpum-doumi",
};

function renderPr(onBack = vi.fn()) {
  render(
    <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={draft} autoNext={false}>
      <PrCreation envText="" onBack={onBack} />
    </Wizard>,
  );
}

async function flush() {
  await act(async () => {
    await vi.runAllTimersAsync();
  });
}

// 브랜치 이름 겹침 말고도 서버가 실패할 수 있다: 멈춘 채로 두지 않고 다시 시도하게 한다
describe("PrCreation 실패", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("서버가 실패하면 PR을 만들지 못했다고 알려 주고 다시 시도할 수 있다", async () => {
    vi.mocked(createBot).mockRejectedValueOnce(new Error("server down"));
    renderPr();
    await flush();
    expect(screen.getByRole("heading", { name: "PR을 만들지 못했어요" })).toBeInTheDocument();
    expect(screen.getByText(/입력한 내용과 올린 문서는 그대로 있어요/)).toBeInTheDocument();

    vi.mocked(createBot).mockRejectedValueOnce(new Error("server down"));
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await flush();
    expect(createBot).toHaveBeenCalledTimes(2);
    expect(vi.mocked(createBot).mock.calls[1][0].rag.newBranch).toBe("obot/banpum-doumi");
  });

  it("레포 선택으로 돌아갈 수 있다", async () => {
    vi.mocked(createBot).mockRejectedValueOnce(new Error("server down"));
    const onBack = vi.fn();
    renderPr(onBack);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "레포 선택으로" }));
    expect(onBack).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/bots/new/repo");
  });
});
