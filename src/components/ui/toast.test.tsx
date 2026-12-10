import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Toast } from "./toast";

describe("Toast", () => {
  it("실패 알림은 경고로 읽히고 초록 체크를 쓰지 않는다", () => {
    const { container } = render(<Toast tone="error" message="PR을 보내지 못했어요" onClose={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("PR을 보내지 못했어요");
    expect(container.querySelector('img[src*="check"]')).toBeNull();
  });

  it("기본은 성공 알림이다", () => {
    render(<Toast message="보냈어요" onClose={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("보냈어요");
  });
});
