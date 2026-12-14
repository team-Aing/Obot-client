import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { createBot } from "@/lib/api/bot";
import { BranchExistsError } from "@/lib/api/rag";
import { mockBots } from "@/lib/mocks";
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
  ragId: "rag_1",
  documents: [
    { id: "d1", name: "반품 정책", fileName: "returns.csv", ext: "csv", recordCount: 18, fieldCount: 3, status: "ready" as const, progress: 1, serverId: "doc_1" },
  ],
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
    expect(vi.mocked(createBot).mock.calls[1][0].target.headBranch).toBe("obot/banpum-doumi");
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

// PR 이 만들어지면 저장해 둔 입력값을 지운다: 새로고침해서 같은 봇을 또 만들지 않게
describe("PrCreation 완료", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    window.sessionStorage.clear();
  });

  it("봇과 PR을 만들면 저장해 둔 입력값을 지운다", async () => {
    window.sessionStorage.setItem("obot:bot-draft", JSON.stringify(draft));
    vi.mocked(createBot).mockResolvedValueOnce({
      bot: mockBots[0],
      pr: {
        number: 7,
        title: "OBot: 반품 도우미",
        url: "https://github.com/acme/shop-api/pull/7",
        head: "obot/banpum-doumi",
        base: "main",
        files: [],
        additions: 10,
        deletions: 0,
        mergeable: true,
      },
    });
    render(
      <Wizard
        title="봇 만들기"
        steps={BOT_WIZARD_STEPS}
        cancelHref="/bots"
        initialDraft={INITIAL_BOT_DRAFT}
        storageKey="obot:bot-draft"
        autoNext={false}
      >
        <PrCreation envText="" onBack={vi.fn()} />
      </Wizard>,
    );
    await flush();
    expect(screen.getByRole("link", { name: "내 봇으로 가기" })).toBeInTheDocument();
    expect(window.sessionStorage.getItem("obot:bot-draft")).toBeNull();
  });
});

describe("PrCreation 단계별 저장", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("서버에 올린 문서 id 와 RAG id, PR 대상으로 봇을 만든다", async () => {
    vi.mocked(createBot).mockRejectedValueOnce(new Error("server down"));
    renderPr();
    await flush();
    expect(vi.mocked(createBot).mock.calls.at(-1)?.[0]).toMatchObject({
      ragId: "rag_1",
      documentIds: ["doc_1"],
      name: "반품 도우미",
      target: { repo: "acme/shop-api", baseBranch: "main", headBranch: "obot/banpum-doumi", autoRouter: true },
    });
  });

  it("서버가 알려 준 진행 단계대로 표시한다", async () => {
    vi.mocked(createBot).mockImplementationOnce(async (_input, { onProgress } = {}) => {
      onProgress?.(2, 4);
      return new Promise(() => {}); // 끝나지 않은 채로 둔다
    });
    renderPr();
    await flush();
    const row = (text: RegExp) => screen.getByText(text).closest("li")!;
    expect(row(/검색 인덱스 만들기/).querySelector(".animate-spin")).toBeNull();
    expect(row(/브랜치에 파일 올리기/).querySelector(".animate-spin")).not.toBeNull();
    expect(row(/PR 열기/).querySelector(".animate-spin")).toBeNull();
  });

  it("봇은 저장됐는데 브랜치가 겹치면, 다시 만들 때 그 봇을 고친다", async () => {
    vi.mocked(createBot).mockImplementationOnce(async (_input, { onSaved } = {}) => {
      onSaved?.({ ...mockBots[0], id: "bot_9" });
      throw new BranchExistsError("obot/banpum-doumi");
    });
    vi.mocked(createBot).mockRejectedValueOnce(new Error("server down"));
    renderPr();
    await flush();
    expect(screen.getByText("이미 있는 이름이에요")).toBeInTheDocument();
    await flush(); // 새 이름 확인
    fireEvent.click(screen.getByRole("button", { name: "이 이름으로 다시 만들기" }));
    await flush();
    expect(vi.mocked(createBot).mock.calls.at(-1)?.[0]).toMatchObject({
      savedBotId: "bot_9",
      target: { headBranch: "obot/banpum-doumi-2" },
    });
  });
});
