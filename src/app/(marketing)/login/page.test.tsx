import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "./page";

let search = new URLSearchParams();
vi.mock("next/navigation", () => ({ useSearchParams: () => search }));

describe("로그인 만료 안내", () => {
  it("?expired=1 로 오면 다시 로그인하라고 알린다", () => {
    search = new URLSearchParams("expired=1");
    render(<LoginPage />);
    expect(screen.getByRole("status")).toHaveTextContent("로그인이 만료됐어요");
    search = new URLSearchParams();
  });

  it("그냥 오면 안내가 없다", () => {
    render(<LoginPage />);
    expect(screen.queryByText(/로그인이 만료됐어요/)).not.toBeInTheDocument();
  });
});

describe("로그인 화면 약관 안내", () => {
  it("이용약관 · 개인정보 처리방침은 밑줄 친 링크다", () => {
    render(<LoginPage />);
    for (const [name, href] of [["이용약관", "/terms"], ["개인정보 처리방침", "/privacy"]]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link.className).toMatch(/\bunderline\b/);
    }
  });

  // GitHub App 은 사용자가 연결한 레포에 PR 을 올린다: "코드에 접근하지 않는다"는 사실과 다르다
  it("로그인 때 받는 정보와 레포 권한을 사실대로 안내한다", () => {
    render(<LoginPage />);
    expect(screen.getByText("로그인할 때는 GitHub 이름과 프로필 사진만 받아요.")).toBeInTheDocument();
    expect(screen.getByText("레포는 직접 연결한 곳에만 PR을 보내요.")).toBeInTheDocument();
    expect(screen.queryByText(/접근하지 않아요/)).toBeNull();
  });
});
