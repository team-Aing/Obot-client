import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Rag } from "@/lib/types";
import { BotForm, type BotFormValue } from "./bot-form";

const VALUE: BotFormValue = { name: "", ragId: "", documentIds: [], role: "", tone: "friendly", language: "한국어" };

// Figma "봇 만들기 · 연결할 RAG가 없을 때" · "봇 수정" 입력칸 (RAG 는 화면에서 "데이터"라고 부른다)
describe("BotForm", () => {
  it("연결할 데이터가 없으면 새 봇 만들기로 보낸다 (문서는 봇을 만들면서 넣는다)", () => {
    render(<BotForm value={VALUE} onChange={vi.fn()} rags={[]} />);
    expect(screen.getByText("답할 때 쓸 데이터와 문서")).toBeInTheDocument();
    expect(screen.getByText("연결할 문서가 아직 없어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "새 봇 만들기" })).toHaveAttribute("href", "/bots/new/input");
    expect(screen.getByPlaceholderText("예: 쇼핑몰 상품 안내 봇이야. 손님이 원하는 조건에 맞는 상품을 추천해 줘.")).toBeInTheDocument();
    expect(screen.queryByText(/RAG/)).not.toBeInTheDocument();
  });

  it("데이터가 있으면 데이터와 쓸 문서를 고른다", () => {
    const rag = { id: "rag_1", name: "상품 안내", documents: [{ id: "d1", name: "상품 목록" }] } as unknown as Rag;
    render(<BotForm value={{ ...VALUE, ragId: "rag_1" }} onChange={vi.fn()} rags={[rag]} />);
    expect(screen.getByText("데이터")).toBeInTheDocument();
    expect(screen.getByText("쓸 문서 · 0개 골랐어요")).toBeInTheDocument();
    expect(screen.queryByText(/RAG/)).not.toBeInTheDocument();
  });
});

describe("BotForm 선택 상자", () => {
  it("데이터를 바꾸면 골라 둔 문서를 비우고, 답변 언어도 고를 수 있다", async () => {
    const rags = [{ id: "rag_1", name: "상품 안내", documents: [] }, { id: "rag_2", name: "반품 안내", documents: [] }] as unknown as Rag[];
    const onChange = vi.fn();
    render(<BotForm value={{ ...VALUE, ragId: "rag_1", documentIds: ["d1"] }} onChange={onChange} rags={rags} />);
    await userEvent.click(screen.getByRole("combobox", { name: "데이터" }));
    await userEvent.click(await screen.findByRole("option", { name: "반품 안내" }));
    expect(onChange).toHaveBeenLastCalledWith({ ragId: "rag_2", documentIds: [] });
    await userEvent.click(screen.getByRole("combobox", { name: "답변 언어" }));
    await userEvent.click(await screen.findByRole("option", { name: "English" }));
    expect(onChange).toHaveBeenLastCalledWith({ language: "English" });
  });
});

// 서버 제한(이름 100자 · 역할 1,000자)을 넘겨 다음 단계에서 실패하지 않게 입력칸에서 막는다
describe("BotForm 글자 수", () => {
  it("이름은 100자, 역할은 1,000자까지만 적을 수 있다", () => {
    render(<BotForm value={VALUE} onChange={vi.fn()} />);
    expect(screen.getByLabelText("봇 이름")).toHaveAttribute("maxlength", "100");
    expect(screen.getByLabelText("봇 역할")).toHaveAttribute("maxlength", "1000");
    expect(screen.queryByText(/자까지 쓸 수 있어요/)).not.toBeInTheDocument();
  });

  it("끝까지 채우면 더 못 쓰는 이유를 알려 준다", () => {
    render(<BotForm value={{ ...VALUE, name: "가".repeat(100), role: "나".repeat(1000) }} onChange={vi.fn()} />);
    expect(screen.getByText("이름은 100자까지 쓸 수 있어요")).toBeInTheDocument();
    expect(screen.getByText("역할은 1,000자까지 쓸 수 있어요")).toBeInTheDocument();
  });
});
