import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AppError from "@/app/error";
import NotFound from "@/app/not-found";

// Next 기본 화면(영어) 대신 우리 말투의 오류 화면을 보여 준다
describe("공통 오류 화면", () => {
  it("없는 주소면 찾을 수 없다고 알려 주고 처음으로 보낸다", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { name: "페이지를 찾을 수 없어요" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "처음으로" })).toHaveAttribute("href", "/");
  });

  it("화면을 그리다 문제가 생기면 다시 시도할 수 있다", () => {
    const retry = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<AppError error={new Error("boom")} retry={retry} />);
    expect(screen.getByRole("heading", { name: "문제가 생겼어요" })).toBeInTheDocument();
    expect(screen.queryByText("boom")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(retry).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "처음으로" })).toHaveAttribute("href", "/");
  });
});
