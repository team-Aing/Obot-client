import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setRagEmbedding } from "@/lib/api/rag";
import { BotEmbeddingStep } from "./bot-embedding-step";

const draft: { embedding: string; ragId?: string; savedEmbedding?: string } = { embedding: "user" };
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/wizard", () => ({ useWizardDraft: () => ({ draft, setDraft: vi.fn() }) }));
vi.mock("@/lib/api/rag", () => ({ setRagEmbedding: vi.fn(async () => {}) }));

afterEach(() => {
  delete draft.ragId;
  delete draft.savedEmbedding;
  vi.clearAllMocks();
});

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

  it("봇 만들기에서 문서보다 먼저 고르므로, 계속을 누르면 문서 업로드로 간다", () => {
    render(<BotEmbeddingStep />);
    fireEvent.click(screen.getByRole("button", { name: "내 API로 계속" }));
    expect(push).toHaveBeenCalledWith("/bots/new/docs");
  });
});

// 다듬기 단계에서 RAG 를 기본값(OBot)으로 만들었으니, 방식이 다르면 서버에도 바꾼다
describe("BotEmbeddingStep 서버 저장", () => {
  it("만든 RAG 와 방식이 다르면 PUT 으로 바꾸고 다음으로 간다", async () => {
    Object.assign(draft, { ragId: "rag_1", savedEmbedding: "obot" });
    render(<BotEmbeddingStep />);
    fireEvent.click(screen.getByRole("button", { name: "내 API로 계속" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/bots/new/docs"));
    expect(setRagEmbedding).toHaveBeenCalledWith("rag_1", "user");
  });

  it("방식이 같으면 다시 보내지 않는다", () => {
    Object.assign(draft, { ragId: "rag_1", savedEmbedding: "user" });
    render(<BotEmbeddingStep />);
    fireEvent.click(screen.getByRole("button", { name: "내 API로 계속" }));
    expect(setRagEmbedding).not.toHaveBeenCalled();
  });

  it("바꾸지 못하면 알려 주고 머문다", async () => {
    Object.assign(draft, { ragId: "rag_1", savedEmbedding: "obot" });
    vi.mocked(setRagEmbedding).mockRejectedValueOnce(new Error("draft 가 아니에요"));
    render(<BotEmbeddingStep />);
    fireEvent.click(screen.getByRole("button", { name: "내 API로 계속" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("draft 가 아니에요");
    expect(push).not.toHaveBeenCalled();
  });
});
