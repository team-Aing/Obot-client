import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EnvKeyList } from "./env-key-list";

describe("EnvKeyList", () => {
  it("OBot 임베딩이면 가린 키 값과 복사 버튼, 답변 LLM 키 목록을 보여 준다", async () => {
    const onCopyEmbedKey = vi.fn();
    render(
      <EnvKeyList
        embedKey={{ name: "OBOT_EMBED_KEY", hint: "OBot 임베딩 키 · 값까지 채워 뒀어요", masked: "obk_live_8f2c••••a91f" }}
        onCopyEmbedKey={onCopyEmbedKey}
      />,
    );

    expect(screen.getByText("OBOT_EMBED_KEY")).toBeInTheDocument();
    expect(screen.getByText("obk_live_8f2c••••a91f")).toBeInTheDocument();
    expect(screen.getByText("답변 LLM")).toBeInTheDocument();
    expect(screen.getByText("쓰는 것 하나만 채워요")).toBeInTheDocument();
    for (const name of ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "GEMINI_API_KEY", "OBOT_LLM_KEY"]) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(screen.getByText("Gemini 쓸 때")).toBeInTheDocument();
    expect(screen.getByText("OBot LLM 쓸 때 · 무료")).toBeInTheDocument();
    // 답변 LLM 은 Claude · GPT · OBot LLM: Ollama 는 다루지 않는다
    expect(document.body.textContent).not.toMatch(/ollama/i);

    await userEvent.click(screen.getByRole("button", { name: "OBOT_EMBED_KEY 복사" }));
    expect(onCopyEmbedKey).toHaveBeenCalledOnce();
  });

  it("값이 없는 임베딩 키면 복사 버튼을 보이지 않는다", () => {
    render(<EnvKeyList embedKey={{ name: "EMBEDDING_API_KEY", hint: "내 임베딩 API 키 · 직접 채워요" }} />);

    expect(screen.getByText("EMBEDDING_API_KEY")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  const embed = { name: "OBOT_EMBED_KEY", hint: "OBot 임베딩 키 · 값까지 채워 뒀어요", masked: "obk_live_8f2c••••a91f" };

  it("OBot LLM 키가 없으면 발급 버튼을 보여 준다", async () => {
    const onIssue = vi.fn();
    render(<EnvKeyList embedKey={embed} llmKey={{ onIssue }} />);
    expect(screen.getByText("Claude · GPT · Gemini 키가 없으면 이걸 쓰세요")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "무료 발급" }));
    expect(onIssue).toHaveBeenCalledOnce();
  });

  it("발급 중에는 발급 버튼을 누를 수 없다", () => {
    render(<EnvKeyList embedKey={embed} llmKey={{ onIssue: vi.fn(), issuing: true }} />);
    expect(screen.getByRole("button", { name: "발급 중…" })).toBeDisabled();
  });

  it("받은 OBot LLM 키는 가린 값과 복사 버튼으로 보여 준다", async () => {
    const onCopy = vi.fn();
    render(<EnvKeyList embedKey={embed} llmKey={{ masked: "obk_llm_aaaab••••dddd", onCopy }} />);
    expect(screen.getByText("obk_llm_aaaab••••dddd")).toBeInTheDocument();
    expect(screen.getByText("OBot LLM 키 · 값까지 채워 뒀어요")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "무료 발급" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "OBOT_LLM_KEY 복사" }));
    expect(onCopy).toHaveBeenCalledOnce();
  });
});
