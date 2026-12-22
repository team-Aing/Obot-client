import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockNewUserSettings, mockSettings, mockUser } from "@/lib/mocks";
import { ApiError } from "@/lib/api/client";
import { deleteAccount, logout, reissueEmbedToken, updateBotDefaults } from "@/lib/api/user";
import { SettingsView } from "./settings-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api/user", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/user")>()),
  logout: vi.fn(async () => {}),
  updateBotDefaults: vi.fn(),
  reissueEmbedToken: vi.fn(),
  deleteAccount: vi.fn(async () => {}),
}));
// 로그아웃 테스트가 바꾼 location 을 다음 테스트로 넘기지 않는다
afterEach(() => vi.unstubAllGlobals());

vi.mock("next-themes", () => ({ useTheme: () => ({ resolvedTheme: "dark", setTheme: vi.fn() }) }));

describe("SettingsView", () => {
  // Figma "설정 · 처음 (가입 직후)" 275:271
  it("방금 가입한 사용자는 레포·토큰이 비어 있다는 안내를 본다", () => {
    render(<SettingsView user={mockUser} settings={mockNewUserSettings} />);
    expect(screen.getByText("아직 연결한 레포가 없어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /GitHub에서 레포 연결하기/ })).toBeInTheDocument();
    expect(screen.getByText("아직 발급한 토큰이 없어요")).toBeInTheDocument();
    expect(screen.getByText("OBot 임베딩으로 데이터를 만들면 여기에 생겨요.")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "OBot 임베딩 (무료)" })).toBeInTheDocument();
  });

  // Figma "설정" 49:1049
  it("연결한 GitHub 계정과 레포별 임베딩 토큰을 보여 준다", () => {
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    for (const account of mockSettings.github) {
      expect(screen.getByRole("link", { name: new RegExp(`${account.login}.*레포 ${account.repoCount}개`) })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "계정 추가하기" })).toBeInTheDocument();
    expect(screen.getByText(mockSettings.embedTokens[0].repo)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다시 발급" })).toBeInTheDocument();
  });

  it("다크모드 글자는 다크 모드에서도 흰 카드 위에서 보이게 색을 바꾸지 않는다", () => {
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    const label = screen.getByText("다크모드", { selector: "span" });
    expect(label.className).not.toMatch(/dark:/);
  });

  // Figma "설정 · 로그아웃 확인" 189:1829
  it("로그아웃 확인 창은 만든 데이터와 봇이 남는다고 알려 준다", () => {
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: "로그아웃" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/만든 데이터와 봇은 그대로 남아요\./)).toBeInTheDocument();
  });

  // 로그인 상태 때 받아 둔 화면 이동 결과(예: / → /rags)가 남지 않도록 페이지를 새로 불러온다
  it("로그아웃하면 페이지를 새로 불러오며 로그인 화면으로 간다", async () => {
    const location = { ...window.location, href: "http://localhost/settings" };
    vi.stubGlobal("location", location);
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: "로그아웃" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "로그아웃" }));
    await waitFor(() => expect(location.href).toBe("/login"));
  });

  // Figma "설정 · 계정 삭제 확인" 189:1920
  it("계정 삭제 확인 창은 사라질 데이터·문서·봇 개수를 보여 주고 '삭제'를 입력해야 버튼이 켜진다", () => {
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: "OBot 계정 삭제" }));
    const dialog = screen.getByRole("dialog");
    const { rags, documents, bots } = mockSettings.counts;
    expect(within(dialog).getByText(`데이터 ${rags}개와 문서 ${documents}개`)).toBeInTheDocument();
    expect(within(dialog).getByText(`봇 ${bots}개`)).toBeInTheDocument();

    const confirm = within(dialog).getByRole("button", { name: "계정 삭제" });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "삭제" } });
    expect(confirm).toBeEnabled();
  });

  it("계정 삭제 확인 창은 OBot 임베딩 · LLM 키를 쓰는 봇이 멈춘다고 알려 준다", () => {
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: "OBot 계정 삭제" }));
    expect(within(screen.getByRole("dialog")).getByText("OBot 임베딩 · LLM 키 · 이 키를 쓰는 봇은 바로 멈춰요")).toBeInTheDocument();
  });
});

describe("SettingsView 실패", () => {
  const fail = () => Promise.reject(new Error("server down"));

  it("기본값을 바꾸지 못하면 알려 주고 원래 값을 그대로 둔다", async () => {
    vi.mocked(updateBotDefaults).mockImplementationOnce(fail);
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    const select = screen.getByRole("combobox", { name: /답변 LLM/ });
    const before = (select as HTMLSelectElement).value;
    fireEvent.change(select, { target: { value: "GPT" } });
    expect(await screen.findByRole("alert")).toHaveTextContent("기본값을 바꾸지 못했어요");
    expect(select).toHaveValue(before);
  });

  it("토큰을 다시 발급하지 못하면 확인 창에서 알려 준다", async () => {
    vi.mocked(reissueEmbedToken).mockImplementationOnce(fail);
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: "다시 발급" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "다시 발급하기" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("토큰을 발급하지 못했어요");
  });

  it("로그아웃하지 못하면 화면을 옮기지 않고 알려 준다", async () => {
    vi.mocked(logout).mockImplementationOnce(fail);
    vi.stubGlobal("location", { ...window.location, href: "http://localhost/settings" });
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: "로그아웃" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "로그아웃" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("로그아웃하지 못했어요");
    expect(window.location.href).toBe("http://localhost/settings");
  });

  it("계정을 삭제하지 못하면 확인 창에서 알려 준다", async () => {
    vi.mocked(deleteAccount).mockImplementationOnce(fail);
    vi.stubGlobal("location", { ...window.location, href: "http://localhost/settings" });
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: /계정 삭제/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "삭제" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "계정 삭제" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("계정을 삭제하지 못했어요");
    expect(window.location.href).toBe("http://localhost/settings");
  });

  it.each([
    ["PR 을 만드는 중(409)이면 서버가 알려 준 이유를 보여 준다", 409, "CONFLICT", "PR을 만드는 중이라 지금은 삭제할 수 없어요"],
    ["다른 서버 에러면 기본 문구를 보여 준다", 405, "METHOD_NOT_ALLOWED", "Method Not Allowed"],
  ])("계정 삭제: %s", async (_, status, code, message) => {
    vi.mocked(deleteAccount).mockImplementationOnce(() => Promise.reject(new ApiError(status, message, code)));
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    fireEvent.click(screen.getByRole("button", { name: /계정 삭제/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "삭제" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "계정 삭제" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      status === 409 ? message : "계정을 삭제하지 못했어요. 잠시 뒤 다시 해 주세요.",
    );
  });
});

// 이름 · 값 칸: 왼쪽 이름은 굵게, 오른쪽 값은 한 단계 작게 해서 한눈에 구분되게
describe("SettingsView 이름 · 값 칸", () => {
  it("왼쪽 이름은 굵고, 오른쪽 값은 이름보다 작다", () => {
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    const label = screen.getByText("답변 LLM", { selector: "span" });
    const value = screen.getByRole("combobox", { name: /답변 LLM/ });
    expect(label.className).toContain("font-medium");
    expect(label.className).toContain("text-base");
    expect(value.className).toContain("text-[15px]");
  });
});

describe("SettingsView 답변 LLM", () => {
  it("답변 LLM 은 Claude · GPT · OBot LLM 을 고를 수 있다 (Ollama 없음)", () => {
    render(<SettingsView user={mockUser} settings={mockSettings} />);
    const select = screen.getByRole("combobox", { name: /답변 LLM/ }) as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(["Claude", "GPT", "OBot"]);
    expect([...select.options].map((o) => o.textContent)).toEqual(["Claude", "GPT", "OBot LLM (무료)"]);
    // 임베딩의 OBot 은 그대로 "OBot 임베딩"
    const embedding = screen.getByRole("combobox", { name: /임베딩/ }) as HTMLSelectElement;
    expect([...embedding.options].find((o) => o.value === "OBot")?.textContent).toBe("OBot 임베딩 (무료)");
  });
});

