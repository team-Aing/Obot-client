import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useCallback, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { getBranches } from "@/lib/api/repo";
import { deleteRag, setRagTarget } from "@/lib/api/rag";
import type { Repo } from "@/lib/types";
import { RepoStep } from "./repo-step";

const replace = vi.fn();
const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace, refresh }) }));
vi.mock("@/lib/api/rag", () => ({ setRagTarget: vi.fn(async () => {}), deleteRag: vi.fn(async () => {}) }));
vi.mock("@/lib/api/repo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/repo")>()),
  getBranches: vi.fn(async () => ["main"]),
}));
vi.mock("@/components/wizard", () => ({
  WizardHeading: ({ title }: { title: string }) => <h1>{title}</h1>,
  useWizardDraft: () => {
    const [draft, set] = useState({
      name: "상품 안내",
      ragId: "rag_1",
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
  it("다시 방문해도 레포를 미리 고르지 않고 최근 사용 배지만 붙인다", () => {
    render(<RepoStep repos={repos} />);
    const recent = screen.getByRole("radio", { name: /acme\/shop-api/ });
    expect(recent).toHaveAttribute("aria-checked", "false");
    expect(within(recent).getByText("최근 사용")).toBeInTheDocument();
    expect(within(screen.getByRole("radio", { name: /acme\/other/ })).queryByText("최근 사용")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  // 어디를 눌러야 하는지 모르겠다는 의견: 고르기 전에도 줄마다 빈 동그라미를 보여 준다
  it("모든 레포 앞에 고르는 표시가 있고, 고른 레포에만 체크가 찬다", () => {
    render(<RepoStep repos={repos} />);
    const mark = (name: RegExp) => within(screen.getByRole("radio", { name })).getByTestId("pick-mark");
    expect(mark(/acme\/shop-api/)).toBeEmptyDOMElement();
    expect(mark(/acme\/other/)).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole("radio", { name: /acme\/other/ }));
    expect(mark(/acme\/other/)).not.toBeEmptyDOMElement();
    expect(mark(/acme\/shop-api/)).toBeEmptyDOMElement();
  });

  it("레포를 고르기 전에는 계속 버튼 아래에 무엇을 해야 하는지 알려 준다", () => {
    render(<RepoStep repos={repos} />);
    expect(screen.getByText("PR 받을 레포를 먼저 골라 주세요")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /acme\/other/ }));
    expect(screen.queryByText("PR 받을 레포를 먼저 골라 주세요")).not.toBeInTheDocument();
  });

  it("언어도 FastAPI 앱도 모르는 레포는 푸시 시각 앞에 점을 남기지 않는다", () => {
    render(<RepoStep repos={[{ ...repos[1], language: "", hasApp: false }]} />);
    expect(screen.getByRole("radio").textContent).toMatch(/푸시$/);
    expect(screen.getByRole("radio").textContent).not.toContain("·");
  });

  it("연결한 레포가 있어도 GitHub에서 다른 레포를 더 연결하고 이 단계로 돌아올 수 있다", () => {
    render(<RepoStep repos={repos} installUrl="https://github.com/apps/obot-bot/installations/new" />);
    expect(screen.getByRole("link", { name: "다른 레포 연결하기" })).toHaveAttribute(
      "href",
      "https://github.com/apps/obot-bot/installations/new?state=%2Fbots%2Fnew%2Frepo",
    );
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
    expect(replace).toHaveBeenCalledWith("/bots/new/repo", { scroll: false });
  });
});

// 봇을 지워도 데이터가 레포를 잡고 있다: 그 데이터를 지우면 같은 레포를 다시 쓸 수 있다
describe("RepoStep 이미 쓰는 레포", () => {
  const taken: Repo[] = [{ ...repos[0], usedBy: { ragId: "rag_old", name: "옛 데이터" } }];

  async function openDelete() {
    const view = render(<RepoStep repos={taken} />);
    fireEvent.click(screen.getByRole("radio"));
    expect(screen.getByRole("button", { name: "계속" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /옛 데이터.*삭제하기/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "삭제하기" }));
    return view;
  }

  it("데이터를 지우면 목록을 다시 불러와 그 레포로 계속할 수 있다", async () => {
    const { rerender } = await openDelete();
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(deleteRag).toHaveBeenCalledWith("rag_old");
    rerender(<RepoStep repos={[repos[0]]} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "계속", hidden: true })).toBeEnabled());
  });

  it("다른 탭에서 이미 지운 데이터(404)면 지운 것으로 본다", async () => {
    refresh.mockClear();
    vi.mocked(deleteRag).mockRejectedValueOnce(new ApiError(404, "RAG를 찾을 수 없어요", "NOT_FOUND"));
    await openDelete();
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("지우지 못하면 서버가 알려 준 이유를 보여 준다", async () => {
    vi.mocked(deleteRag).mockRejectedValueOnce(new ApiError(409, "봇을 먼저 삭제해 주세요", "CONFLICT"));
    await openDelete();
    expect(await screen.findByText("봇을 먼저 삭제해 주세요")).toBeInTheDocument();
  });
});

// 명세서 RAG 만들기 ③: 계속을 누르면 PR 대상을 저장한다
describe("RepoStep PR 대상 저장", () => {
  it("레포 · 브랜치 · 라우터 연결을 저장하고 마지막 단계로 간다", async () => {
    render(<RepoStep repos={repos} />);
    fireEvent.click(screen.getByRole("radio", { name: /acme\/shop-api/ }));
    fireEvent.click(screen.getByRole("button", { name: "계속" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/bots/new/confirm"));
    expect(setRagTarget).toHaveBeenCalledWith("rag_1", {
      repo: "acme/shop-api",
      baseBranch: "main",
      headBranch: "obot/sangpum-annae",
      autoRouter: true,
    });
  });

  it("쓰기 권한이 없으면(403) 알려 주고 머문다", async () => {
    push.mockClear();
    vi.mocked(setRagTarget).mockRejectedValueOnce(new ApiError(403, "forbidden"));
    render(<RepoStep repos={repos} />);
    fireEvent.click(screen.getByRole("radio", { name: /acme\/shop-api/ }));
    fireEvent.click(screen.getByRole("button", { name: "계속" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("이 레포에 쓸 권한이 없어요");
    expect(push).not.toHaveBeenCalled();
  });
});

describe("RepoStep 연결 · 브랜치 검사", () => {
  it("GitHub 계정이 없으면 계정 연결 안내를 보여 준다", () => {
    render(<RepoStep repos={[]} connectUrl="http://api.test/auth/github/login?next=%2Fbots%2Fnew%2Frepo" />);
    expect(screen.getByRole("link", { name: "GitHub 계정 연결하기" })).toHaveAttribute(
      "href",
      "http://api.test/auth/github/login?next=%2Fbots%2Fnew%2Frepo",
    );
    expect(screen.queryByText("아직 연결한 레포가 없어요")).not.toBeInTheDocument();
  });

  it("연결한 레포가 없으면 서버가 준 App 설치 주소로 보낸다", () => {
    render(<RepoStep repos={[]} installUrl="https://github.com/apps/obot-bot/installations/new" />);
    expect(screen.getByRole("link", { name: /GitHub에서 레포 연결하기/ })).toHaveAttribute(
      "href",
      "https://github.com/apps/obot-bot/installations/new?state=%2Fbots%2Fnew%2Frepo",
    );
    // 같은 탭: 새 탭이면 탭마다 저장한 입력값을 잃는다
    expect(screen.getByRole("link", { name: /GitHub에서 레포 연결하기/ })).not.toHaveAttribute("target");
  });

  it("OBot 브랜치가 PR 받을 브랜치와 같으면 알리고 계속을 막는다", () => {
    render(<RepoStep repos={repos} />);
    fireEvent.click(screen.getByRole("radio", { name: /acme\/shop-api/ }));
    const head = screen.getByRole("textbox", { name: "OBot이 만들 브랜치" });
    fireEvent.change(head, { target: { value: "main" } });
    expect(screen.getByRole("alert")).toHaveTextContent("obot/");
    expect(screen.getByRole("button", { name: "계속" })).toBeDisabled();
  });

  it("FastAPI 앱 경로를 찾았으면 그 파일 이름을 보여 준다", () => {
    render(<RepoStep repos={[{ ...repos[0], appPath: "src/server.py" }]} />);
    fireEvent.click(screen.getByRole("radio", { name: /acme\/shop-api/ }));
    expect(screen.getByText("# src/server.py")).toBeInTheDocument();
    expect(screen.getByText("PR에서 src/server.py에 두 줄을 넣어 드려요")).toBeInTheDocument();
  });
});

describe("RepoStep 레포 없을 때 돌아오면", () => {
  it("탭으로 돌아오면 목록을 다시 불러온다", () => {
    refresh.mockClear();
    render(<RepoStep repos={[]} />);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(refresh).toHaveBeenCalled();
  });

  it("레포가 있으면 다시 불러오지 않는다", () => {
    refresh.mockClear();
    render(<RepoStep repos={repos} />);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("RepoStep 앱 연결 안내", () => {
  const noApp = [{ ...repos[1], hasApp: false }];

  // obot_rag/__init__.py 는 비어 있다: 서버(Obot-Server app/pipeline/files.py)가 넣는 줄과 같아야 한다
  it("직접 넣을 코드는 서버가 PR에 넣는 import 줄과 같다", () => {
    render(<RepoStep repos={repos} />);
    expect(screen.getByText("+ from obot_rag.router import router as obot_router")).toBeInTheDocument();
  });

  it("빈 레포면 PR을 만들 수 없다고 알리고 넘어가지 못하게 한다", async () => {
    vi.mocked(getBranches).mockResolvedValueOnce([]);
    render(<RepoStep repos={noApp} />);
    fireEvent.click(screen.getByRole("radio"));
    expect(await screen.findByText("아직 커밋이 없는 빈 레포예요")).toBeInTheDocument();
    expect(screen.queryByText(/PR은 그대로 만들 수 있어요/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "계속" })).toBeDisabled();
  });

  it("브랜치를 확인하지 못했거나 커밋이 있으면 앱만 못 찾았다고 알린다", async () => {
    vi.mocked(getBranches).mockRejectedValueOnce(new Error("down"));
    render(<RepoStep repos={noApp} />);
    fireEvent.click(screen.getByRole("radio"));
    expect(await screen.findByText(/PR은 그대로 만들 수 있어요/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "계속" })).toBeEnabled());
  });
});
