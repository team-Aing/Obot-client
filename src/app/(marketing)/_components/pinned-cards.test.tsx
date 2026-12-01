import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PinnedCards, activeIndex, cardMotion, scrollProgress } from "./pinned-cards";

describe("scrollProgress", () => {
  it("구간 시작 전에는 0, 끝난 뒤에는 1", () => {
    expect(scrollProgress(100, 3000, 900)).toBe(0);
    expect(scrollProgress(-5000, 3000, 900)).toBe(1);
  });

  it("고정된 동안 0→1로 늘어난다", () => {
    // 높이 3000, 화면 900 → 고정 구간 2100px
    expect(scrollProgress(-1050, 3000, 900)).toBeCloseTo(0.5);
  });
});

describe("activeIndex", () => {
  it("처음·끝에서 잠깐 머문 뒤 0 → 마지막까지 이어서 움직인다", () => {
    expect(activeIndex(0, 3)).toBe(0);
    expect(activeIndex(0.05, 3)).toBe(0);
    expect(activeIndex(0.5, 3)).toBeCloseTo(1);
    expect(activeIndex(0.95, 3)).toBe(2);
    expect(activeIndex(1, 3)).toBe(2);
  });
});

describe("cardMotion", () => {
  it("가운데 카드는 그대로, 옆 카드는 옆으로 밀리고 흐려진다", () => {
    expect(cardMotion(0)).toEqual({ x: 0, scale: 1, opacity: 1 });

    const next = cardMotion(1);
    expect(next.x).toBeGreaterThan(0);
    expect(next.scale).toBeLessThan(1);
    expect(next.opacity).toBeLessThan(1);

    expect(cardMotion(-1).x).toBe(-next.x);
  });

  it("두 칸 이상 떨어진 카드는 안 보인다", () => {
    expect(cardMotion(2).opacity).toBe(0);
  });
});

describe("PinnedCards", () => {
  it("제목과 모든 카드를 보여준다", () => {
    render(
      <PinnedCards
        heading={<h2>세 단계면 충분해요</h2>}
        cards={[<p key="a">카드 1</p>, <p key="b">카드 2</p>]}
      />,
    );

    expect(screen.getByRole("heading", { name: "세 단계면 충분해요" })).toBeInTheDocument();
    expect(screen.getByText("카드 1")).toBeInTheDocument();
    expect(screen.getByText("카드 2")).toBeInTheDocument();
  });
});
