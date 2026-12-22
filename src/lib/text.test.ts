import { describe, expect, it } from "vitest";
import { branchNameFor, romanize, timeAgo } from "./text";

describe("romanize", () => {
  it("한글을 소리 나는 대로 로마자로 바꾼다", () => {
    expect(romanize("상품 안내")).toBe("sangpum annae");
    expect(romanize("사내 규정")).toBe("sanae gyujeong");
    expect(romanize("FAQ 봇")).toBe("FAQ bot");
  });
});

describe("branchNameFor", () => {
  it("RAG 이름으로 obot/ 브랜치 이름을 만든다", () => {
    expect(branchNameFor("상품 안내")).toBe("obot/sangpum-annae");
    expect(branchNameFor("  Shop FAQ!! ")).toBe("obot/shop-faq");
    expect(branchNameFor("")).toBe("obot/new-rag");
  });

  // 서버의 봇 주소(slug)는 100자까지: 한글 100자를 로마자로 바꾸면 훌쩍 넘는다
  it("긴 이름은 봇 주소가 100자를 넘지 않게, 되도록 낱말 사이에서 자른다", () => {
    const slug = (name: string) => branchNameFor(name).slice("obot/".length);
    expect(slug("상".repeat(100))).toHaveLength(100);
    expect(slug(`${"a".repeat(60)} ${"b".repeat(60)}`)).toBe("a".repeat(60));
    expect(slug(`${"a".repeat(100)} b`)).toBe("a".repeat(100));
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("분 · 시간 · 일 · 주 단위로 보여 준다", () => {
    expect(timeAgo("2026-12-01T11:58:00Z", now)).toBe("방금");
    expect(timeAgo("2026-12-01T11:30:00Z", now)).toBe("30분 전");
    expect(timeAgo("2026-12-01T10:00:00Z", now)).toBe("2시간 전");
    expect(timeAgo("2026-11-28T12:00:00Z", now)).toBe("3일 전");
    expect(timeAgo("2026-11-24T12:00:00Z", now)).toBe("1주 전");
  });
});
