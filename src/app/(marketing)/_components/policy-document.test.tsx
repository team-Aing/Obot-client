import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PRIVACY } from "../privacy/content";
import { TERMS } from "../terms/content";
import { PolicyDocument } from "./policy-document";

const SAMPLE = `# 약관
2026년 1월 1일

## 제1장 총칙

### 제1조 (목적)

본문 **굵게** \`KEY\` 끝.

1. 첫째
   - 안쪽 하나
   - 안쪽 둘
2. 둘째

- 점 하나
`;

describe("PolicyDocument", () => {
  it("제목 · 장 · 조를 단계에 맞는 제목으로 그린다", () => {
    render(<PolicyDocument text={SAMPLE} />);
    expect(screen.getByRole("heading", { level: 1, name: "약관" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "제1장 총칙" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "제1조 (목적)" })).toBeInTheDocument();
  });

  it("번호 목록 안의 점 목록은 그 번호에 넣고, 번호는 이어진다", () => {
    const { container } = render(<PolicyDocument text={SAMPLE} />);
    const items = container.querySelectorAll("ol > li");
    expect(items).toHaveLength(2);
    expect(within(items[0] as HTMLElement).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["안쪽 하나", "안쪽 둘"]);
    expect(items[1]).toHaveTextContent("둘째");
    expect(screen.getByText("점 하나")).toBeInTheDocument();
  });

  it("굵은 글씨와 코드 표시를 글자 그대로 남기지 않는다", () => {
    render(<PolicyDocument text={SAMPLE} />);
    expect(screen.getByText("굵게").tagName).toBe("STRONG");
    expect(screen.getByText("KEY").tagName).toBe("CODE");
  });

  it("표는 머리글과 칸으로 나누고 구분선 줄은 그리지 않는다", () => {
    render(<PolicyDocument text={"| 기관 | 전화 |\n| --- | --- |\n| 신고센터 | **118** |"} />);
    expect(screen.getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["기관", "전화"]);
    expect(screen.getAllByRole("cell").map((c) => c.textContent)).toEqual(["신고센터", "118"]);
  });

  it("링크는 새 탭으로 연다", () => {
    render(<PolicyDocument text="[kopico.go.kr](https://www.kopico.go.kr)" />);
    const link = screen.getByRole("link", { name: "kopico.go.kr" });
    expect(link).toHaveAttribute("href", "https://www.kopico.go.kr");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("로그인으로 돌아가는 버튼이 있다", () => {
    render(<PolicyDocument text={SAMPLE} />);
    expect(screen.getByRole("link", { name: "로그인으로 돌아가기" })).toHaveAttribute("href", "/login");
  });
});

describe("이용약관 내용", () => {
  it("제1조부터 제22조까지 빠짐없이 있고, 덜 정해진 곳이나 서식 기호가 남지 않는다", () => {
    const { container } = render(<PolicyDocument text={TERMS} />);
    const articles = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent?.match(/^제(\d+)조/)?.[1]);
    expect(articles).toEqual(Array.from({ length: 22 }, (_, i) => String(i + 1)));
    expect(container.textContent).not.toMatch(/확인 필요|\*\*|`|\\|@|^#/m);
  });
});

describe("개인정보 처리방침 내용", () => {
  it("제1조부터 제11조까지 있고 표 3개를 그리며 덜 정해진 곳이나 서식 기호가 남지 않는다", () => {
    const { container } = render(<PolicyDocument text={PRIVACY} />);
    const articles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.match(/^제(\d+)조/)?.[1]);
    expect(articles).toEqual(Array.from({ length: 11 }, (_, i) => String(i + 1)));
    expect(screen.getAllByRole("table")).toHaveLength(3);
    expect(container.textContent).not.toMatch(/확인 필요|입력 필요|\*\*|\||\]\(|\\/);
  });
});
