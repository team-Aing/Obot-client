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

  // 봇 만들기는 입력부터 PR까지 한 흐름: 6단계 모두 같은 배경 · 같은 뒤로/취소 색 (보라색 아님)
  it("봇 만들기는 어느 단계든 같은 배경과 같은 뒤로 · 취소 색을 쓴다", () => {
    const steps = [
      { href: "/bots/new/input", label: "입력" },
      { href: "/bots/new/prompt", label: "다듬기" },
      { href: "/bots/new/docs", label: "문서 업로드" },
    ];
    const look = (path: string, backLabel: string) => {
      pathname = path;
      const { container, unmount } = render(
        <Wizard title="봇 만들기" steps={steps} cancelHref="/bots" initialDraft={{}} autoNext={false} variant="bot">
          <p>단계 내용</p>
        </Wizard>,
      );
      const back = screen.getByRole("link", { name: backLabel });
      const result = {
        bg: (container.firstElementChild as HTMLElement).className.match(/bg-[\w-]+/)?.[0],
        back: back.className.match(/text-app-[\w-]+/)?.[0],
        cancel: screen.getByRole("button", { name: "취소" }).className.match(/text-app-[\w-]+/)?.[0],
        icon: back.querySelector("img")?.getAttribute("src"),
      };
      unmount();
      return result;
    };

    const prompt = look("/bots/new/prompt", "입력");
    const docs = look("/bots/new/docs", "다듬기");
    expect(prompt).toEqual(docs);
    expect(prompt.bg).toBe("bg-canvas"); // 헤더 있는 화면과 같은 배경
    expect(prompt.back).toBe("text-app-title");
    expect(prompt.cancel).toBe("text-app-title");
    expect(prompt.icon).not.toContain("purple");
  });
});
