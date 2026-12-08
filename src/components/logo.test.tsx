import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo } from "./logo";

describe("Logo", () => {
  it("새 워드마크 OBot을 보여준다", () => {
    render(<Logo />);
    expect(screen.getByText("OBot")).toBeInTheDocument();
  });

  it("라이트·다크용 봇 마크를 둘 다 넣고 스크린리더에서는 숨긴다", () => {
    const { container } = render(<Logo />);
    const marks = container.querySelectorAll("img");
    expect([...marks].map((m) => m.getAttribute("src"))).toEqual([
      "/brand/mark.svg",
      "/brand/mark-dark.svg",
    ]);
    marks.forEach((m) => expect(m).toHaveAttribute("alt", ""));
  });

  it("밝은 배경 전용 화면에서는 다크 모드여도 라이트 로고만 쓴다", () => {
    const { container } = render(<Logo tone="light" />);
    const marks = container.querySelectorAll("img");
    expect([...marks].map((m) => m.getAttribute("src"))).toEqual(["/brand/mark.svg"]);
    expect(marks[0].className).not.toMatch(/dark:/);
    expect(screen.getByText("OBot").className).not.toMatch(/text-logo-ink(\s|$)/);
  });
});
