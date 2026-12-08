import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BotFace } from "./bot-face";

function srcs(container: HTMLElement) {
  return [...container.querySelectorAll("img")].map((m) => m.getAttribute("src"));
}

describe("BotFace", () => {
  it("기본 표정은 라이트·다크 그림을 함께 넣는다", () => {
    const { container } = render(<BotFace mood="default" />);
    expect(srcs(container)).toEqual([
      "/brand/faces/default.svg",
      "/brand/faces/default-dark.svg",
    ]);
  });

  it("읽는 중 표정을 고를 수 있다", () => {
    const { container } = render(<BotFace mood="reading" />);
    expect(srcs(container)).toEqual([
      "/brand/faces/reading.svg",
      "/brand/faces/reading-dark.svg",
    ]);
  });

  // Figma "오봇 표정" 385:249: 다 됐어요(PR 생성 완료, 봇 저장) · 앗(파일 오류, 연결 실패)
  it.each(["done", "oops"] as const)("%s 표정도 라이트·다크 그림을 함께 넣는다", (mood) => {
    const { container } = render(<BotFace mood={mood} />);
    expect(srcs(container)).toEqual([`/brand/faces/${mood}.svg`, `/brand/faces/${mood}-dark.svg`]);
  });

  it("장식 그림이라 스크린리더에서는 숨긴다", () => {
    const { container } = render(<BotFace mood="default" />);
    container.querySelectorAll("img").forEach((m) => expect(m).toHaveAttribute("alt", ""));
  });
});
