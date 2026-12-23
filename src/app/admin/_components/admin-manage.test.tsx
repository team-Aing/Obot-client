import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { mockAdminContents, mockAdminFailures, mockAdminKeys, mockAdminUsers } from "@/lib/mocks";
import type { AdminUser } from "@/lib/types";
import { AdminContents } from "./admin-contents";
import { AdminFailures } from "./admin-failures";
import { AdminKeys } from "./admin-keys";
import { AdminNav } from "./admin-nav";
import { AdminUsers } from "./admin-users";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/users" }));
vi.mock("@/lib/api/admin", () => ({
  ADMIN_REASON_MAX: 255,
  getAdminUsers: vi.fn(),
  getAdminContents: vi.fn(),
  getAdminKeys: vi.fn(),
  getAdminFailures: vi.fn(),
  suspendUser: vi.fn(async () => {}),
  unsuspendUser: vi.fn(async () => {}),
  revokeAdminKey: vi.fn(async () => {}),
  deleteAdminContent: vi.fn(async () => {}),
}));
beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.useRealTimers());

const page = <T,>(items: T[], total = items.length) => ({ items, total });
const row = (text: string | RegExp) => screen.getByText(text).closest("li") as HTMLElement;
const dialog = () => within(screen.getByRole("dialog"));
const renderUsers = (users = page(mockAdminUsers)) => render(<AdminUsers initial={users} suspendedCount={1} />);

describe("AdminNav", () => {
  it("메뉴 5개를 보여 주고 지금 화면을 표시한다", () => {
    render(<AdminNav />);
    expect(screen.getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["현황", "/admin"],
      ["사용자", "/admin/users"],
      ["봇 · 데이터", "/admin/contents"],
      ["키", "/admin/keys"],
      ["실패 기록", "/admin/failures"],
    ]);
    expect(screen.getByRole("link", { name: "사용자" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "현황" })).not.toHaveAttribute("aria-current");
  });
});

describe("AdminUsers", () => {
  it("이유를 적어야 정지할 수 있고, 정지하면 이유와 정지된 수를 바꾼다", async () => {
    renderUsers();
    expect(screen.getByText("5명 중 1명이 정지됐어요.")).toBeInTheDocument();
    await userEvent.click(within(row("haneul-dev")).getByRole("button", { name: "정지" }));
    expect(screen.getByRole("dialog", { name: "haneul-dev 님을 정지할까요?" })).toHaveTextContent("바로 OBot을 쓸 수 없어요");
    expect(dialog().getByRole("textbox")).toHaveAttribute("maxlength", "255");
    expect(dialog().getByRole("button", { name: "정지" })).toBeDisabled();
    await userEvent.type(dialog().getByRole("textbox"), " 도배 ");
    await userEvent.click(dialog().getByRole("button", { name: "정지" }));
    expect(api.suspendUser).toHaveBeenCalledWith("u_haneul-dev", "도배");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(within(row("haneul-dev")).getByText("도배")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("정지했어요");
    expect(screen.getByText("5명 중 2명이 정지됐어요.")).toBeInTheDocument();
  });

  it("정지를 푼다", async () => {
    renderUsers();
    await userEvent.click(within(row("spam-tester9")).getByRole("button", { name: "정지 해제" }));
    await userEvent.click(dialog().getByRole("button", { name: "정지 해제" }));
    expect(api.unsuspendUser).toHaveBeenCalledWith("u_spam-tester9");
    await waitFor(() => expect(within(row("spam-tester9")).getByRole("button", { name: "정지" })).toBeInTheDocument());
  });

  it("실패하면 서버가 준 이유를 토스트로 보여 주고 목록은 그대로 둔다", async () => {
    vi.mocked(api.suspendUser).mockRejectedValueOnce(new ApiError(409, "이미 정지된 사용자예요", "CONFLICT"));
    renderUsers();
    await userEvent.click(within(row("haneul-dev")).getByRole("button", { name: "정지" }));
    await userEvent.type(dialog().getByRole("textbox"), "도배");
    await userEvent.click(dialog().getByRole("button", { name: "정지" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("이미 정지된 사용자예요");
    expect(within(row("haneul-dev")).getByRole("button", { name: "정지" })).toBeInTheDocument();
  });

  it("관리자 계정에는 정지 버튼이 없고, 활동 시각은 보여 주지 않는다", () => {
    renderUsers();
    expect(within(row("admin-01")).queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/활동/)).not.toBeInTheDocument();
  });

  it("거르기는 바로, 찾기는 입력을 멈추면 서버에 묻는다", async () => {
    vi.useFakeTimers();
    vi.mocked(api.getAdminUsers).mockResolvedValue(page([]));
    renderUsers();
    await act(async () => fireEvent.click(screen.getByRole("radio", { name: "정지" })));
    expect(api.getAdminUsers).toHaveBeenLastCalledWith({ filter: "suspended", q: "", offset: 0 });
    expect(screen.getByText("찾는 사용자가 없어요")).toBeInTheDocument();
    for (const value of ["h", "ha", " han "]) fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
    expect(api.getAdminUsers).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTime(300));
    expect(api.getAdminUsers).toHaveBeenCalledTimes(2);
    expect(api.getAdminUsers).toHaveBeenLastCalledWith({ filter: "suspended", q: "han", offset: 0 });
  });

  it("늦게 온 이전 결과는 버린다", async () => {
    let slow!: (value: { items: AdminUser[]; total: number }) => void;
    vi.mocked(api.getAdminUsers)
      .mockReturnValueOnce(new Promise((resolve) => (slow = resolve)))
      .mockResolvedValueOnce(page([mockAdminUsers[1]]));
    renderUsers();
    await userEvent.click(screen.getByRole("radio", { name: "정지" }));
    await userEvent.click(screen.getByRole("radio", { name: "정상" }));
    await screen.findByText("minji-lab");
    await act(async () => slow(page([mockAdminUsers[2]])));
    expect(screen.queryByText("spam-tester9")).not.toBeInTheDocument();
  });

  it("더 있으면 이어서 불러온다", async () => {
    vi.mocked(api.getAdminUsers).mockResolvedValue(page(mockAdminUsers.slice(2), 5));
    renderUsers(page(mockAdminUsers.slice(0, 2), 5));
    await userEvent.click(screen.getByRole("button", { name: "더 보기 (2 / 5)" }));
    expect(api.getAdminUsers).toHaveBeenCalledWith({ filter: "all", q: "", offset: 2 });
    expect(await screen.findByText("spam-tester9")).toBeInTheDocument();
    expect(screen.getByText("haneul-dev")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /더 보기/ })).not.toBeInTheDocument();
  });
});

describe("AdminContents", () => {
  const renderContents = () => render(<AdminContents initial={page(mockAdminContents)} />);
  const openDelete = (name: string) => userEvent.click(within(row(name)).getByRole("button", { name: "삭제" }));

  it("이름을 똑같이 입력해야 삭제하고 목록을 다시 받는다", async () => {
    vi.mocked(api.getAdminContents).mockResolvedValue(page([mockAdminContents[0]]));
    renderContents();
    await openDelete("무료 쿠폰 받기");
    expect(screen.getByRole("dialog", { name: "무료 쿠폰 받기 봇을 삭제할까요?" })).toHaveTextContent("마지막 봇이라 데이터도 함께 지워져요");
    await userEvent.type(dialog().getByRole("textbox"), "무료 쿠폰");
    expect(dialog().getByRole("button", { name: "삭제" })).toBeDisabled();
    await userEvent.type(dialog().getByRole("textbox"), " 받기");
    await userEvent.click(dialog().getByRole("button", { name: "삭제" }));
    expect(api.deleteAdminContent).toHaveBeenCalledWith("bot", "bot_coupon", true);
    await waitFor(() => expect(screen.queryByText("무료 쿠폰 받기")).not.toBeInTheDocument());
    expect(screen.queryByText("쿠폰 목록")).not.toBeInTheDocument();
  });

  it("데이터에 연결된 봇이 있으면 함께 지워진다고 알린다", async () => {
    renderContents();
    await openDelete("쿠폰 목록");
    expect(screen.getByRole("dialog")).toHaveTextContent("연결된 봇 1개도 함께 지워져요");
  });

  it("머지된 코드는 레포에 남는다고 알리고, 해당 없는 안내는 넣지 않는다", async () => {
    renderContents();
    await openDelete("급식 도우미");
    expect(screen.getByRole("dialog")).toHaveTextContent("이미 머지된 코드는 사용자 레포에 남아 있어요");
    expect(screen.getByRole("dialog")).not.toHaveTextContent("함께 지워져요");
  });

  it("이름이 없는 데이터는 정한 문구로 보여 주고 그 문구로 확인한다", async () => {
    vi.mocked(api.getAdminContents).mockResolvedValue(page([]));
    renderContents();
    await openDelete("이름 없는 데이터");
    expect(screen.getByRole("dialog", { name: "이름 없는 데이터를 삭제할까요?" })).toBeInTheDocument();
    await userEvent.type(dialog().getByRole("textbox"), "이름 없는 데이터");
    await userEvent.click(dialog().getByRole("button", { name: "삭제" }));
    expect(api.deleteAdminContent).toHaveBeenCalledWith("rag", "rag_draft", false);
  });
});

describe("AdminKeys", () => {
  it("이유를 적고 폐기하면 폐기됨으로 바뀌고 버튼이 사라진다", async () => {
    render(<AdminKeys initial={page(mockAdminKeys)} />);
    expect(within(row(/^obk_Lw81/)).getByText(/아직 쓴 적 없음/)).toBeInTheDocument();
    await userEvent.click(within(row(/^obk_7Qf2/)).getByRole("button", { name: "폐기" }));
    await userEvent.type(dialog().getByRole("textbox"), "유출");
    await userEvent.click(dialog().getByRole("button", { name: "폐기" }));
    expect(api.revokeAdminKey).toHaveBeenCalledWith("key_1", "유출");
    await waitFor(() => expect(within(row(/^obk_7Qf2/)).getByText("폐기됨")).toBeInTheDocument());
    expect(within(row(/^obk_7Qf2/)).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("AdminFailures", () => {
  it("종류를 골라 서버에 묻고, 목록을 못 받으면 알린다", async () => {
    vi.mocked(api.getAdminFailures).mockRejectedValueOnce(new Error("끊김"));
    render(<AdminFailures initial={page(mockAdminFailures)} />);
    expect(screen.getByText("파일이 50MB를 넘어요")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "PR 생성" }));
    expect(api.getAdminFailures).toHaveBeenCalledWith({ filter: "pull_request", q: "", offset: 0 });
    expect(await screen.findByRole("alert")).toHaveTextContent("목록을 불러오지 못했어요");
  });
});
