import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminHeader } from "./admin-header";

const user = { id: "u_1", name: "이건우", avatarUrl: "https://a/1.png", role: "admin" as const };

describe("AdminHeader", () => {
  it("이름 왼쪽에 GitHub 프로필 사진을 보여 준다", () => {
    const { container } = render(<AdminHeader user={user} />);
    expect(screen.getByText("이건우")).toBeInTheDocument();
    const photo = container.querySelector('img[src="https://a/1.png"]')!;
    expect(photo).toBeInTheDocument();
    expect(photo.compareDocumentPosition(screen.getByText("이건우"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("사진이 없으면 이름 첫 글자를 보여 준다", () => {
    render(<AdminHeader user={{ ...user, avatarUrl: "" }} />);
    expect(screen.getByText("이")).toBeInTheDocument();
  });

  it("로고를 누르면 일반 화면(내 봇)으로 간다", () => {
    render(<AdminHeader user={user} />);
    expect(screen.getByRole("link", { name: "OBot 홈" })).toHaveAttribute("href", "/bots");
  });
});
