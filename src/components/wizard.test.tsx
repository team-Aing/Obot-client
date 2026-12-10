import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Wizard } from "./wizard";

let pathname = "/bots/new/input";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const STEPS = [
  { href: "/bots/new/input", label: "입력" },
  { href: "/bots/new/confirm", label: "다듬기" },
];

function renderBotWizard() {
  return render(
    <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={{}} autoNext={false} variant="bot">
      <p>단계 내용</p>
    </Wizard>,
  );
}

describe("Wizard", () => {
  // 만들기 화면은 단계에만 집중하도록 왼쪽 위에 로고·화면 이름을 두지 않는다
  it("봇 만들기 첫 단계 왼쪽 위에 로고와 화면 이름이 없다", () => {
    pathname = "/bots/new/input";
    const { container } = renderBotWizard();
    expect(container.querySelector('img[src*="/brand/mark"]')).toBeNull();
    expect(screen.queryByText("봇 만들기")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "취소" })).toBeInTheDocument();
  });

  it("다음 단계부터는 왼쪽 위에 이전 단계로 돌아가는 링크가 있다", () => {
    pathname = "/bots/new/confirm";
    renderBotWizard();
    expect(screen.getByRole("link", { name: "입력" })).toHaveAttribute("href", "/bots/new/input");
  });

  // 봇 만들기의 뒤로·취소는 보라색이 아니라 거의 검은 회색. 데이터 단계(문서·임베딩·레포·PR)는 원래 회색 그대로
  it("뒤로 · 취소는 어느 단계에서도 보라색이 아니다", () => {
    const steps = [
      { href: "/bots/new/input", label: "입력", variant: "bot" as const },
      { href: "/bots/new/prompt", label: "다듬기", variant: "bot" as const },
      { href: "/bots/new/docs", label: "문서 업로드" },
    ];
    const renderAt = (path: string) => {
      pathname = path;
      return render(
        <Wizard title="봇 만들기" steps={steps} cancelHref="/bots" initialDraft={{}} autoNext={false}>
          <p>단계 내용</p>
        </Wizard>,
      );
    };

    const { unmount } = renderAt("/bots/new/prompt");
    const back = screen.getByRole("link", { name: "입력" });
    expect(back.className).toContain("text-app-title");
    expect(back.className).not.toContain("text-app-purple");
    expect(back.querySelector("img")?.getAttribute("src")).not.toContain("purple");
    expect(screen.getByRole("button", { name: "취소" }).className).toContain("text-app-title");
    unmount();

    renderAt("/bots/new/docs");
    expect(screen.getByRole("link", { name: "다듬기" }).className).not.toContain("text-app-purple");
    expect(screen.getByRole("button", { name: "취소" }).className).not.toContain("text-app-purple");
  });
});
