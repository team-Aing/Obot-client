import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { addRagDocument, deleteRagDocument, nameRag, renameRagDocument, startRag } from "@/lib/api/rag";
import { INITIAL_BOT_DRAFT } from "../../draft";
import { BOT_WIZARD_STEPS } from "../../steps";
import { BotDocsStep } from "./bot-docs-step";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/bots/new/docs",
}));
vi.mock("@/lib/api/rag", () => ({
  startRag: vi.fn(async () => ({ ragId: "rag_1" })),
  addRagDocument: vi.fn(async (_ragId: string, input: { name: string }) => ({ id: `doc_${input.name}`, name: input.name })),
  replaceRagDocument: vi.fn(async () => ({})),
  deleteRagDocument: vi.fn(async () => {}),
  renameRagDocument: vi.fn(async (_r: string, _d: string, name: string) => ({ name })),
  nameRag: vi.fn(async (_r: string, name: string) => name),
}));

afterEach(() => vi.clearAllMocks());

function renderDocs() {
  render(
    <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={INITIAL_BOT_DRAFT} autoNext={false}>
      <BotDocsStep />
    </Wizard>,
  );
}

const csv = (name: string) => new File(["name,price\n가방,1000\n신발,2000\n"], name, { type: "text/csv" });

function pick(...files: File[]) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  fireEvent.change(input, { target: { files } });
}

// 명세서 RAG 만들기 ②: 처음 파일을 넣을 때 RAG 를 만들고, 읽은 파일은 바로 올린다
describe("BotDocsStep 서버 저장", () => {
  it("파일을 여러 개 넣어도 RAG 는 한 번만 만들고, 문서마다 올린다", async () => {
    renderDocs();
    pick(csv("products.csv"), csv("faq.csv"));
    await waitFor(() => expect(addRagDocument).toHaveBeenCalledTimes(2));
    expect(startRag).toHaveBeenCalledTimes(1);
    expect(startRag).toHaveBeenCalledWith("obot");
    expect(vi.mocked(addRagDocument).mock.calls[0]).toEqual([
      "rag_1",
      expect.objectContaining({ name: "products", fileName: "products.csv", recordCount: 2 }),
    ]);
  });

  it("다음으로 갈 때 바뀐 문서 이름과 데이터 이름을 저장한다", async () => {
    renderDocs();
    pick(csv("products.csv"));
    await waitFor(() => expect(screen.getByRole("button", { name: "계속" })).toBeEnabled());
    fireEvent.change(screen.getByLabelText("1번 문서 이름"), { target: { value: "상품 목록" } });
    fireEvent.change(screen.getByPlaceholderText("예: 상품 안내"), { target: { value: "상품 안내" } });
    fireEvent.click(screen.getByRole("button", { name: "계속" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/bots/new/repo"));
    expect(renameRagDocument).toHaveBeenCalledWith("rag_1", "doc_products", "상품 목록");
    expect(nameRag).toHaveBeenCalledWith("rag_1", "상품 안내");
  });

  it("이름을 저장하지 못하면(이름 겹침 등) 알려 주고 머문다", async () => {
    vi.mocked(nameRag).mockRejectedValueOnce(new Error("이미 있는 이름이에요"));
    renderDocs();
    pick(csv("products.csv"));
    await waitFor(() => expect(screen.getByRole("button", { name: "계속" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "계속" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("이미 있는 이름이에요");
    expect(push).not.toHaveBeenCalled();
  });

  it("올린 문서를 빼면 서버에서도 지운다", async () => {
    renderDocs();
    pick(csv("products.csv"));
    await waitFor(() => expect(addRagDocument).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "계속" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "products 빼기" }));
    await waitFor(() => expect(screen.queryByLabelText("1번 문서 이름")).not.toBeInTheDocument());
    expect(deleteRagDocument).toHaveBeenCalledWith("rag_1", "doc_products");
  });

  it("올리지 못하면 그 문서에 서버 메시지를 보여 준다", async () => {
    vi.mocked(addRagDocument).mockRejectedValueOnce(new Error("JSON·JSONL·CSV만 올릴 수 있어요"));
    renderDocs();
    pick(csv("products.csv"));
    expect(await screen.findByText("JSON·JSONL·CSV만 올릴 수 있어요")).toBeInTheDocument();
  });
});

// 백엔드 제한: 파일당 20MB · 계정 합계 100MB, 건수 제한 없음 (Obot-Server docs/spec.md F-05)
it("올릴 수 있는 용량을 백엔드 제한대로 안내한다", () => {
  renderDocs();
  expect(screen.getByText("JSON · JSONL · CSV · 파일당 20MB, 모두 합쳐 100MB까지")).toBeInTheDocument();
  expect(screen.queryByText(/10,000건/)).not.toBeInTheDocument();
});
