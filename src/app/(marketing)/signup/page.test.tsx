import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SignupPage from "./page";

// 계정 만드는 요청은 이 테스트와 상관없다
vi.mock("./_components/signup-progress", () => ({ SignupProgress: () => null }));

describe("가입 화면 안내", () => {
  // GitHub App 은 사용자가 연결한 레포에 PR 을 올린다: "코드에 접근하지 않는다"는 사실과 다르다
  it("로그인 때 받는 정보와 레포 권한을 사실대로 안내한다", () => {
    render(<SignupPage />);
    expect(screen.getByText("로그인할 때는 GitHub 이름과 프로필 사진만 받아요.")).toBeInTheDocument();
    expect(screen.getByText("레포는 직접 연결한 곳에만 PR을 보내요.")).toBeInTheDocument();
    expect(screen.queryByText(/접근하지 않아요/)).toBeNull();
  });
});
