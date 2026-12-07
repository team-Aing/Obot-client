import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import RagEmbeddingStep from "./page";

const draft = { embedding: "custom" };
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/wizard", () => ({ useWizardDraft: () => ({ draft, setDraft: vi.fn() }) }));

// Figma "임베딩" (338:654): 유료를 골라도 API 종류를 묻지 않는다
describe("RagEmbeddingStep", () => {
  it("유료를 골라도 '어떤 API를 쓰나요?'를 보여주지 않는다", () => {
    render(<RagEmbeddingStep />);
    expect(screen.queryByText("어떤 API를 쓰나요?")).not.toBeInTheDocument();
  });

  it("유료를 고르면 바로 '내 API로 계속'을 누를 수 있다", () => {
    render(<RagEmbeddingStep />);
    expect(screen.getByRole("button", { name: "내 API로 계속" })).toBeEnabled();
  });
});
