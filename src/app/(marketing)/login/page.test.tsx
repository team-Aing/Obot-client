import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LoginPage from "./page";

describe("로그인 화면 약관 안내", () => {
  it("이용약관 · 개인정보 처리방침은 밑줄 친 링크다", () => {
    render(<LoginPage />);
    for (const [name, href] of [["이용약관", "/terms"], ["개인정보 처리방침", "/privacy"]]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link.className).toMatch(/\bunderline\b/);
    }
  });
});
