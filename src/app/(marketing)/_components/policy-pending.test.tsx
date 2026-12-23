import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PolicyPending } from "./policy-pending";

describe("PolicyPending", () => {
  it("문서 제목과 준비 중 안내, 돌아갈 링크를 보여준다", () => {
    render(<PolicyPending title="개인정보 처리방침" />);
    expect(screen.getByRole("heading", { name: "개인정보 처리방침" })).toBeInTheDocument();
    expect(screen.getByText(/준비하고 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "로그인으로 돌아가기" })).toHaveAttribute("href", "/login");
  });
});
