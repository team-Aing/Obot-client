import { render, screen, within } from "@testing-library/react";
import { useCallback, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Repo } from "@/lib/types";
import { RepoStep } from "./repo-step";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace }) }));
vi.mock("@/components/wizard", () => ({
  WizardHeading: ({ title }: { title: string }) => <h1>{title}</h1>,
  useWizardDraft: () => {
    const [draft, set] = useState({
      name: "상품 안내",
      repo: "",
      baseBranch: "main",
      newBranch: "",
      newBranchEdited: false,
      autoRouter: true,
    });
    // 실제 훅처럼 setDraft 는 렌더가 바뀌어도 같은 함수여야 한다 (useEffect 의존성)
    const setDraft = useCallback((p: object) => set((d) => ({ ...d, ...p })), []);
    return { draft, setDraft };
  },
}));

const pushed = new Date().toISOString();
const repos: Repo[] = [
  { fullName: "acme/shop-api", language: "Python", hasApp: true, pushedAt: pushed, defaultBranch: "main", lastUsed: true },
  { fullName: "acme/other", language: "Python", hasApp: true, pushedAt: pushed, defaultBranch: "main" },
];

describe("RepoStep", () => {
  // Figma "레포선택 · 이미 연결한 레포가 있을 때 (다시 방문)"
  it("다시 방문하면 최근에 쓴 레포를 미리 고르고 최근 사용 배지를 붙인다", () => {
    render(<RepoStep repos={repos} />);
    const recent = screen.getByRole("radio", { name: /acme\/shop-api/ });
    expect(recent).toHaveAttribute("aria-checked", "true");
    expect(within(recent).getByText("최근 사용")).toBeInTheDocument();
    expect(within(screen.getByRole("radio", { name: /acme\/other/ })).queryByText("최근 사용")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  // Figma "레포선택 · 레포 연결하고 돌아왔을 때"
  it("GitHub에서 레포를 연결하고 돌아오면 연결된 개수를 알리고 아무것도 고르지 않는다", () => {
    render(<RepoStep repos={repos} justConnected />);
    expect(screen.getByRole("status")).toHaveTextContent("GitHub 레포 2개가 연결됐어요. PR 받을 레포를 골라 주세요");
    screen.getAllByRole("radio").forEach((r) => expect(r).toHaveAttribute("aria-checked", "false"));
    expect(screen.getByRole("button", { name: "계속" })).toBeDisabled();
  });

  it("연결하고 돌아온 표시는 주소에서 지워서 새로고침해도 다시 뜨지 않는다", () => {
    render(<RepoStep repos={repos} justConnected />);
    expect(replace).toHaveBeenCalledWith("/rags/new/repo", { scroll: false });
  });
});
