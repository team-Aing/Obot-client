import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GuideSlides } from "./guide-slides";

const title = () => screen.getByRole("heading", { level: 3 }).textContent;
const next = () => fireEvent.click(screen.getByRole("button", { name: "다음" }));

describe("GuideSlides", () => {
  it("첫 장만 보이고 이전은 누를 수 없다", () => {
    render(<GuideSlides />);
    expect(title()).toBe("봇의 역할을 적어요");
    expect(screen.getByText("1 / 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "이전" })).toBeDisabled();
  });

  it("다음 · 이전으로 한 장씩 넘긴다", () => {
    render(<GuideSlides />);
    next();
    expect(title()).toBe("프롬프트는 AI가 써 줘요");
    fireEvent.click(screen.getByRole("button", { name: "이전" }));
    expect(title()).toBe("봇의 역할을 적어요");
  });

  it("마지막 장에서는 처음부터 다시 볼 수 있다", () => {
    render(<GuideSlides />);
    for (let i = 0; i < 4; i++) next();
    expect(title()).toBe("머지하면 끝이에요");
    expect(screen.queryByRole("button", { name: "다음" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "처음부터 다시 보기" }));
    expect(title()).toBe("봇의 역할을 적어요");
  });

  it("점을 누르면 그 장으로 바로 간다", () => {
    render(<GuideSlides />);
    fireEvent.click(screen.getByRole("button", { name: "4번째 설명 보기" }));
    expect(title()).toBe("PR 받을 레포를 골라요");
    expect(screen.getByRole("button", { name: "4번째 설명 보기" })).toHaveAttribute("aria-current", "step");
  });

  it("키보드 화살표로도 넘기고 양 끝에서는 멈춘다", () => {
    render(<GuideSlides />);
    const deck = screen.getByRole("region", { name: "OBot 사용법" });
    fireEvent.keyDown(deck, { key: "ArrowLeft" });
    expect(title()).toBe("봇의 역할을 적어요");
    for (let i = 0; i < 9; i++) fireEvent.keyDown(deck, { key: "ArrowRight" });
    expect(title()).toBe("머지하면 끝이에요");
  });
});
