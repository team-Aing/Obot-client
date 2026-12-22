import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrandMark, Logo } from "./logo";

describe("Logo", () => {
  it("새 워드마크 OBot을 보여준다", () => {
    render(<Logo />);
    expect(screen.getByText("OBot")).toBeInTheDocument();
  });

  it("compact 면 좁은 화면에서 워드마크를 숨겨 메뉴 자리를 낸다", () => {
    render(<Logo compact />);
    expect(screen.getByText("OBot")).toHaveClass("hidden", "sm:inline");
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

  it("큰 마크만 따로 쓸 때도 테마에 맞는 마크 하나만 보이게 둘 다 넣는다", () => {
    const { container } = render(<BrandMark width={52} height={56} />);
    const marks = [...container.querySelectorAll("img")];
    expect(marks.map((m) => [m.getAttribute("src"), m.getAttribute("width"), m.className])).toEqual([
      ["/brand/mark.svg", "52", "dark:hidden"],
      ["/brand/mark-dark.svg", "52", "hidden dark:block"],
    ]);
  });
});
