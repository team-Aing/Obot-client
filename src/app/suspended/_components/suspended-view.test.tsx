import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SuspendedView } from "./suspended-view";

it("서버가 준 문구를 그대로 보여 주고 다른 계정으로 로그인할 길을 준다", () => {
  render(<SuspendedView message="광고성 봇을 반복해서 만들어 정지됐어요" />);
  expect(screen.getByRole("heading", { name: "계정이 정지됐어요" })).toBeInTheDocument();
  expect(screen.getByText("광고성 봇을 반복해서 만들어 정지됐어요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "다른 계정으로 로그인" })).toHaveAttribute("href", "/login?expired=1");
});
