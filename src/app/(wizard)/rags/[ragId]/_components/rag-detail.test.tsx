import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { addRagDocument, deleteRagDocument, reissueEmbedKey, sendRagChanges } from "@/lib/api/rag";
import { mockRags } from "@/lib/mocks";
import { RagDetail } from "./rag-detail";

vi.mock("@/lib/api/rag", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/rag")>()),
  addRagDocument: vi.fn(),
  deleteRagDocument: vi.fn(),
  sendRagChanges: vi.fn(),
  reissueEmbedKey: vi.fn(),
}));
vi.mock("@/lib/data-file", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data-file")>()),
  inspectDataFile: vi.fn(async (f: File) => ({ fileName: f.name, ext: "CSV" as const, recordCount: 3, fieldCount: 2 })),
}));

// Figma "상세 · 문서 목록 (한 칸)": 흰 카드 한 칸에 문서를 가로로 나란히
describe("RagDetail 문서 목록", () => {
  const rag = mockRags[0];

  it("문서마다 이름·파일 정보·교체·삭제를 한 칸 안에 보여준다", () => {
    render(<RagDetail rag={rag} />);
    const list = screen.getByRole("list", { name: "문서 목록" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(rag.documents.length);

    const first = within(items[0]);
    expect(first.getByText("상품 목록")).toBeInTheDocument();
    expect(first.getByText("products.csv · 레코드 128건")).toBeInTheDocument();
    expect(first.getByRole("button", { name: "교체" })).toBeInTheDocument();
    expect(first.getByRole("button", { name: "삭제" })).toBeInTheDocument();
  });

  it("교체한 문서에는 교체됨 표시가 붙는다", () => {
    render(<RagDetail rag={rag} />);
    const items = within(screen.getByRole("list", { name: "문서 목록" })).getAllByRole("listitem");
    expect(within(items[1]).getByText("교체됨")).toBeInTheDocument();
    expect(within(items[0]).queryByText("교체됨")).not.toBeInTheDocument();
  });

  it("문서는 가로로 나란히 놓이고 두 번째 칸부터 왼쪽 구분선이 있다", () => {
    render(<RagDetail rag={rag} />);
    const list = screen.getByRole("list", { name: "문서 목록" });
    expect(list.className).toMatch(/sm:flex-row/);
    const items = within(list).getAllByRole("listitem");
    items.forEach((li) => expect(li.className).toMatch(/flex-1/));
    expect(items[1].className).toMatch(/sm:border-l/);
  });
});

describe("RagDetail 실패", () => {
  const rag = mockRags[0];
  const fail = () => Promise.reject(new Error("server down"));

  it("변경사항 PR을 보내지 못하면 알려 주고 다시 누를 수 있다", async () => {
    vi.mocked(sendRagChanges).mockImplementationOnce(fail);
    render(<RagDetail rag={rag} />);
    fireEvent.click(screen.getByRole("button", { name: "변경사항 PR 보내기" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("PR을 보내지 못했어요");
    expect(screen.getByRole("button", { name: "변경사항 PR 보내기" })).toBeEnabled();
  });

  it("문서를 삭제하지 못하면 확인 창에서 알려 주고 목록은 그대로 둔다", async () => {
    vi.mocked(deleteRagDocument).mockImplementationOnce(fail);
    render(<RagDetail rag={rag} />);
    const items = within(screen.getByRole("list", { name: "문서 목록" })).getAllByRole("listitem");
    fireEvent.click(within(items[0]).getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제하기" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("문서를 삭제하지 못했어요");
    // 확인 창이 열려 있으면 뒤 화면은 가려져(aria-hidden) 있다
    const list = screen.getByRole("list", { name: "문서 목록", hidden: true });
    expect(within(list).getAllByRole("listitem", { hidden: true })).toHaveLength(items.length);
  });

  it("키를 다시 발급하지 못하면 확인 창에서 알려 준다", async () => {
    vi.mocked(reissueEmbedKey).mockImplementationOnce(fail);
    render(<RagDetail rag={rag} />);
    fireEvent.click(screen.getByRole("button", { name: "재발급" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "다시 발급하기" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("키를 발급하지 못했어요");
  });

  it("문서를 추가하지 못하면 추가 창에서 알려 준다", async () => {
    vi.mocked(addRagDocument).mockImplementationOnce(fail);
    render(<RagDetail rag={rag} />);
    fireEvent.click(screen.getByRole("button", { name: "+ 문서 추가" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByPlaceholderText("예: 반품 정책"), { target: { value: "반품 정책" } });
    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(["a,b\n1,2"], "returns.csv")] } });
    const add = await within(dialog).findByRole("button", { name: "추가하기" });
    await vi.waitFor(() => expect(add).toBeEnabled());
    fireEvent.click(add);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("문서를 올리지 못했어요");
  });
});
