import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SuspendedView } from "./suspended-view";

it("정지됐다는 것과 서버가 준 이유, 봇과 데이터가 어떻게 되는지 알려 준다", () => {
  render(<SuspendedView message="광고성 봇을 반복해서 생성" />);
  expect(screen.getByRole("heading", { name: "해당 계정은 정지되었습니다" })).toBeInTheDocument();
  expect(screen.getByText("정지 이유").parentElement).toHaveTextContent("광고성 봇을 반복해서 생성");
  expect(screen.getByText(/OBot 키를 쓰는 봇도 멈춰요/)).toBeInTheDocument();
  expect(screen.getByText(/봇과 데이터는 지워지지 않아요/)).toBeInTheDocument();
});

it("로그아웃 버튼은 로그아웃 주소로 POST 한다", () => {
  render(<SuspendedView message="도배" />);
  const form = screen.getByRole("button", { name: "로그아웃" }).closest("form");
  expect(form).toHaveAttribute("action", "/suspended/logout");
  expect(form).toHaveAttribute("method", "post");
});
