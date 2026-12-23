import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { addRagDocument, deleteRag, deleteRagDocument, getRagEmbedKey, getRagLlmKey, reissueEmbedKey, reissueLlmKey, renameRagDocument, replaceRagDocument, sendRagChanges } from "@/lib/api/rag";
import { mockRags } from "@/lib/mocks";
import { setOpenedFromDone } from "@/lib/rag-return";
import { RagDetail } from "./rag-detail";

const push = vi.fn();
const back = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, back }) }));
vi.mock("@/lib/api/rag", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/rag")>()),
  addRagDocument: vi.fn(),
  deleteRag: vi.fn(async () => {}),
  deleteRagDocument: vi.fn(),
  getRagEmbedKey: vi.fn(async () => ({ key: "obk_live_full", masked: "obk_live_••••" })),
  getRagLlmKey: vi.fn(async () => null),
  sendRagChanges: vi.fn(),
  reissueEmbedKey: vi.fn(),
  reissueLlmKey: vi.fn(),
  renameRagDocument: vi.fn(),
  replaceRagDocument: vi.fn(),
}));
vi.mock("@/lib/data-file", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data-file")>()),
  inspectDataFile: vi.fn(async (f: File) => ({ fileName: f.name, ext: "CSV" as const, recordCount: 3, fieldCount: 2 })),
}));

describe("RagDetail 왼쪽 위 버튼", () => {
  afterEach(() => act(() => setOpenedFromDone(null)));

  it("PR 완료 화면에서 열었으면 이전 화면으로 돌아간다", () => {
    setOpenedFromDone(mockRags[0].id);
    render(<RagDetail rag={mockRags[0]} />);
    expect(screen.queryByRole("link", { name: "나의 RAG" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "이전으로" }));
    expect(back).toHaveBeenCalled();
  });

  it("다른 곳에서 열었으면 나의 RAG 로 간다", () => {
    setOpenedFromDone("다른_rag");
    render(<RagDetail rag={mockRags[0]} />);
    expect(screen.getByRole("link", { name: "나의 RAG" })).toHaveAttribute("href", "/rags");
  });
});

describe("RagDetail 데이터 삭제", () => {
  it("확인하면 지우고 목록으로 돌아간다", async () => {
    render(<RagDetail rag={mockRags[0]} />);
    fireEvent.click(screen.getByRole("button", { name: "이 데이터 삭제" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "삭제하기" }));
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/rags"));
    expect(deleteRag).toHaveBeenCalledWith(mockRags[0].id);
  });
});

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

// 명세서 35 문서 이름 수정: 이름만 바뀌고 slug(챗봇 API 주소)는 그대로, 레포 반영은 변경 PR 로
describe("RagDetail 문서 이름 수정", () => {
  const rag = mockRags[0]; // 상품 목록 · 자주 묻는 질문(교체됨) · 배송 정책

  async function openRename(index = 0) {
    render(<RagDetail rag={rag} />);
    const items = within(screen.getByRole("list", { name: "문서 목록" })).getAllByRole("listitem");
    fireEvent.click(within(items[index]).getByRole("button", { name: "이름 수정" }));
    const dialog = await screen.findByRole("dialog");
    return { dialog, input: within(dialog).getByLabelText("문서 이름") as HTMLInputElement };
  }

  it("이름 수정 창은 지금 이름을 채워 두고, slug 는 그대로라고 알려 준다", async () => {
    const { dialog, input } = await openRename();
    expect(within(dialog).getByRole("heading", { name: "문서 이름 수정" })).toBeInTheDocument();
    expect(input.value).toBe("상품 목록");
    expect(dialog).toHaveTextContent("POST /obot/rag/products/chat");
    expect(dialog).toHaveTextContent("변경사항 PR을 보내야 레포에 반영돼요");
  });

  it("이름이 비었거나 그대로면 저장할 수 없다", async () => {
    const { dialog, input } = await openRename();
    const save = within(dialog).getByRole("button", { name: "저장" });
    expect(save).toBeDisabled();
    fireEvent.change(input, { target: { value: "   " } });
    expect(save).toBeDisabled();
    fireEvent.change(input, { target: { value: "전체 상품" } });
    expect(save).toBeEnabled();
  });

  it("저장하면 목록 이름이 바뀌고 이름 바뀜 표시와 함께 바뀐 문서로 센다", async () => {
    vi.mocked(renameRagDocument).mockResolvedValueOnce({ name: "전체 상품" });
    const { dialog, input } = await openRename();
    fireEvent.change(input, { target: { value: " 전체 상품 " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    expect(renameRagDocument).toHaveBeenCalledWith(rag.id, rag.documents[0].id, "전체 상품");
    const items = within(screen.getByRole("list", { name: "문서 목록" })).getAllByRole("listitem");
    expect(within(items[0]).getByText("전체 상품")).toBeInTheDocument();
    expect(within(items[0]).getByText("이름 바뀜")).toBeInTheDocument();
    expect(screen.getByText("바뀐 문서 2개")).toBeInTheDocument();
    expect(screen.getByText("POST /obot/rag/products/chat")).toBeInTheDocument();
  });

  it("이름을 바꾸지 못하면 창에서 알려 주고 목록은 그대로 둔다", async () => {
    vi.mocked(renameRagDocument).mockRejectedValueOnce(new Error("server down"));
    const { dialog, input } = await openRename();
    fireEvent.change(input, { target: { value: "전체 상품" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("이름을 바꾸지 못했어요");
    expect(screen.getByText("상품 목록", { selector: "span" })).toBeInTheDocument();
  });
});

describe("RagDetail 키 복사", () => {
  // 브라우저처럼 내용(Promise)이 준비될 때까지 기다린다
  function stubClipboard() {
    const copied: string[] = [];
    vi.stubGlobal("ClipboardItem", class { constructor(public data: Record<string, Promise<Blob>>) {} });
    vi.stubGlobal("navigator", {
      clipboard: {
        writeText: async (text: string) => void copied.push(text),
        write: async ([item]: { data: Record<string, Promise<Blob>> }[]) => {
          const blob = await item.data["text/plain"];
          const reader = new FileReader(); // jsdom 의 Blob 에는 text() 가 없다
          reader.readAsText(blob);
          await new Promise((done) => (reader.onload = done));
          copied.push(reader.result as string);
        },
      },
    });
    return copied;
  }
  afterEach(() => vi.unstubAllGlobals());

  const clickCopy = () => {
    render(<RagDetail rag={mockRags[0]} />);
    fireEvent.click(screen.getByRole("button", { name: "OBOT_EMBED_KEY 복사" }));
  };

  it("가리지 않은 임베딩 키를 복사하고, LLM 키가 없으면 그 줄은 없다", async () => {
    const copied = stubClipboard();
    clickCopy();
    expect(await screen.findByText("OBOT_EMBED_KEY를 복사했어요")).toBeInTheDocument();
    expect(copied).toEqual(["OBOT_EMBED_KEY=obk_live_full"]);
    expect(screen.queryByText("OBOT_LLM_KEY")).not.toBeInTheDocument();
  });

  it.each(["obot", "user"] as const)("LLM 키를 발급했으면 따로 복사한다 (임베딩: %s)", async (embedding) => {
    vi.mocked(getRagLlmKey).mockResolvedValueOnce({ key: "obk_llm_full", masked: "obk_llm_••••" });
    const copied = stubClipboard();
    render(<RagDetail rag={{ ...mockRags[0], embedding }} llmKeyMasked="obk_llm_••••" />);
    expect(screen.getByText("obk_llm_••••")).toBeInTheDocument();
    expect(screen.queryAllByText("OBOT_EMBED_KEY")).toHaveLength(embedding === "obot" ? 1 : 0);
    fireEvent.click(screen.getByRole("button", { name: "OBOT_LLM_KEY 복사" }));
    expect(await screen.findByText("OBOT_LLM_KEY를 복사했어요")).toBeInTheDocument();
    expect(copied).toEqual(["OBOT_LLM_KEY=obk_llm_full"]);
  });

  it("키를 받기 전, 누른 순간에 클립보드 쓰기를 시작한다 (Safari)", () => {
    stubClipboard();
    const write = vi.spyOn(navigator.clipboard, "write");
    vi.mocked(getRagEmbedKey).mockReturnValueOnce(new Promise(() => {}));
    clickCopy();
    expect(write).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "OBOT_EMBED_KEY 복사" })).toBeDisabled();
  });

  it("ClipboardItem 이 없는 브라우저에서도 복사한다", async () => {
    const copied = stubClipboard();
    Reflect.deleteProperty(globalThis, "ClipboardItem");
    clickCopy();
    expect(await screen.findByText("OBOT_EMBED_KEY를 복사했어요")).toBeInTheDocument();
    expect(copied).toEqual(["OBOT_EMBED_KEY=obk_live_full"]);
  });

  it("PR 을 보낸 뒤 복사해도 알림에 PR 링크가 붙지 않는다", async () => {
    stubClipboard();
    vi.mocked(sendRagChanges).mockResolvedValueOnce({ prNumber: 17 });
    render(<RagDetail rag={mockRags[0]} />);
    fireEvent.click(screen.getByRole("button", { name: "변경사항 PR 보내기" }));
    expect(await screen.findByRole("link", { name: "보기" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "OBOT_EMBED_KEY 복사" }));
    await screen.findByText("OBOT_EMBED_KEY를 복사했어요");
    expect(screen.queryByRole("link", { name: "보기" })).not.toBeInTheDocument();
  });

  it("키를 받지 못하면 복사됐다고 하지 않고 알려 준다", async () => {
    vi.mocked(getRagEmbedKey).mockRejectedValueOnce(new Error("server down"));
    const copied = stubClipboard();
    clickCopy();
    expect(await screen.findByRole("alert")).toHaveTextContent("키를 복사하지 못했어요");
    expect(copied).toEqual([]);
    expect(screen.getByRole("button", { name: "OBOT_EMBED_KEY 복사" })).toBeInTheDocument();
  });
});

describe("RagDetail 실패", () => {
  const rag = mockRags[0];
  const fail = () => Promise.reject(new Error("server down"));

  it("공개 레포면 확인을 받고, 확인하면 공개 확인과 함께 다시 보낸다", async () => {
    vi.mocked(sendRagChanges)
      .mockRejectedValueOnce(new ApiError(400, "공개 레포", "VALIDATION_ERROR", true))
      .mockResolvedValueOnce({ prNumber: 17 });
    render(<RagDetail rag={rag} />);
    fireEvent.click(screen.getByRole("button", { name: "변경사항 PR 보내기" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("공개 레포예요");
    fireEvent.click(within(dialog).getByRole("button", { name: "공개돼도 괜찮아요" }));
    expect(await screen.findByRole("link", { name: "GitHub에서 보기" })).toHaveAttribute("href", expect.stringContaining("/pull/17"));
    expect(sendRagChanges).toHaveBeenLastCalledWith(rag.id, true);
  });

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
    fireEvent.click(screen.getByRole("button", { name: "OBOT_EMBED_KEY 재발급" }));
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

describe("RagDetail 키 재발급", () => {
  const reissue = async (name: string) => {
    fireEvent.click(screen.getByRole("button", { name: `${name} 재발급` }));
    const dialog = await screen.findByRole("dialog");
    return { dialog, confirm: () => fireEvent.click(within(dialog).getByRole("button", { name: "다시 발급하기" })) };
  };

  it("LLM 키 줄에서 재발급하면 LLM 키만 바뀌고 새 값을 보여 준다", async () => {
    vi.mocked(reissueEmbedKey).mockClear();
    vi.mocked(reissueLlmKey).mockResolvedValueOnce({ key: "obk_llm_new", masked: "obk_llm_새키" });
    render(<RagDetail rag={mockRags[0]} llmKeyMasked="obk_llm_옛키" />);
    const { dialog, confirm } = await reissue("OBOT_LLM_KEY");
    expect(dialog).toHaveTextContent("OBot LLM 키를 다시 발급할까요?");
    expect(dialog).toHaveTextContent("obk_llm_옛키");
    confirm();
    expect(await screen.findByText("OBOT_LLM_KEY=obk_llm_new")).toBeInTheDocument();
    expect(screen.getByText("obk_llm_새키")).toBeInTheDocument();
    expect(screen.getByText(mockRags[0].embedKeyMasked)).toBeInTheDocument();
    expect(reissueLlmKey).toHaveBeenCalledWith(mockRags[0].id);
    expect(reissueEmbedKey).not.toHaveBeenCalled();
  });

  it("임베딩 키 줄에서 재발급하면 임베딩 키만 바뀐다", async () => {
    vi.mocked(reissueLlmKey).mockClear();
    vi.mocked(reissueEmbedKey).mockResolvedValueOnce({ key: "obk_live_new", masked: "obk_live_새키" });
    render(<RagDetail rag={mockRags[0]} llmKeyMasked="obk_llm_옛키" />);
    const { dialog, confirm } = await reissue("OBOT_EMBED_KEY");
    expect(dialog).toHaveTextContent("OBot 임베딩 키를 다시 발급할까요?");
    confirm();
    expect(await screen.findByText("OBOT_EMBED_KEY=obk_live_new")).toBeInTheDocument();
    expect(screen.getByText("obk_live_새키")).toBeInTheDocument();
    expect(screen.getByText("obk_llm_옛키")).toBeInTheDocument();
    expect(reissueLlmKey).not.toHaveBeenCalled();
  });
});

// 파일 내용이 잘못됐으면 "잠시 뒤 다시" 해도 소용없다: 백엔드가 알려 준 이유를 보여 준다
describe("RagDetail 파일을 백엔드가 거절했을 때", () => {
  const rag = mockRags[0];
  const badFile = async () => {
    throw new ApiError(422, "JSON 형식이 올바르지 않아요", "INVALID_FILE");
  };

  it("문서 추가 창에 이유를 보여 준다", async () => {
    vi.mocked(addRagDocument).mockImplementationOnce(badFile);
    render(<RagDetail rag={rag} />);
    fireEvent.click(screen.getByRole("button", { name: "+ 문서 추가" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByPlaceholderText("예: 반품 정책"), { target: { value: "반품 정책" } });
    fireEvent.change(dialog.querySelector('input[type="file"]')!, { target: { files: [new File(["{"], "a.json")] } });
    const add = await within(dialog).findByRole("button", { name: "추가하기" });
    await vi.waitFor(() => expect(add).toBeEnabled());
    fireEvent.click(add);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("JSON 형식이 올바르지 않아요");
  });

  it("문서를 바꿀 때도 이유를 보여 준다", async () => {
    vi.mocked(replaceRagDocument).mockImplementationOnce(badFile);
    const { container } = render(<RagDetail rag={rag} />);
    const items = within(screen.getByRole("list", { name: "문서 목록" })).getAllByRole("listitem");
    fireEvent.click(within(items[0]).getByRole("button", { name: "교체" }));
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [new File(["{"], "a.json")] } });
    expect(await screen.findByText("JSON 형식이 올바르지 않아요")).toBeInTheDocument();
  });
});
