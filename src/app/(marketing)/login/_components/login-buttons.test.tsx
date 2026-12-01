import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { getLoginUrl } from "@/lib/api/user";
import { LoginButtons } from "./login-buttons";

describe("LoginButtons", () => {
  it("GitHub·DataGSM 로그인 링크를 보여준다", () => {
    render(<LoginButtons />);

    expect(screen.getByRole("link", { name: "GitHub로 계속하기" })).toHaveAttribute(
      "href",
      getLoginUrl("github"),
    );
    expect(screen.getByRole("link", { name: "DataGSM으로 계속하기" })).toHaveAttribute(
      "href",
      getLoginUrl("datagsm"),
    );
  });

  it("GitHub 버튼을 누르면 이동 중 상태로 바뀐다", async () => {
    render(<LoginButtons />);

    await userEvent.click(screen.getByRole("link", { name: "GitHub로 계속하기" }));

    const github = screen.getByRole("link", { name: "GitHub로 이동하고 있어요…" });
    expect(github).toHaveAttribute("aria-busy", "true");
  });

  it("Cmd/Ctrl+클릭으로 새 탭에서 열면 이동 중 상태로 바뀌지 않는다", () => {
    render(<LoginButtons />);

    fireEvent.click(screen.getByRole("link", { name: "GitHub로 계속하기" }), { metaKey: true });

    expect(screen.getByRole("link", { name: "GitHub로 계속하기" })).not.toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("뒤로 가기로 돌아오면 이동 중 상태를 푼다", async () => {
    render(<LoginButtons />);
    await userEvent.click(screen.getByRole("link", { name: "GitHub로 계속하기" }));

    const pageshow = new Event("pageshow");
    Object.defineProperty(pageshow, "persisted", { value: true });
    act(() => {
      window.dispatchEvent(pageshow);
    });

    expect(screen.getByRole("link", { name: "GitHub로 계속하기" })).toBeInTheDocument();
  });
});
