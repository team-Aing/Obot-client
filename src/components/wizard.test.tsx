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
});
