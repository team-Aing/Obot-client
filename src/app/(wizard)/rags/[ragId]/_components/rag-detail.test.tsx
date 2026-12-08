import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockRags } from "@/lib/mocks";
import { RagDetail } from "./rag-detail";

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
