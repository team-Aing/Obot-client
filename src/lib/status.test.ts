import { describe, expect, it } from "vitest";
import { mockBots, mockRags } from "./mocks";
import { botStatusBadge, isBotPending, ragStatusBadge } from "./status";

// 상태값은 API 명세서를 따른다: 봇 draft · modified · pr_open · merged / RAG draft · pr_open · changes_pending · merged · failed
describe("botStatusBadge", () => {
  const bot = { ...mockBots[0], prNumber: 12 };

  it("명세서의 봇 상태마다 배지 글자와 색을 정한다", () => {
    expect(botStatusBadge({ ...bot, status: "draft" })).toEqual({ label: "새 봇 · PR 대기", tone: "amber" });
    expect(botStatusBadge({ ...bot, status: "modified" })).toEqual({ label: "수정됨 · PR 대기", tone: "amber" });
    expect(botStatusBadge({ ...bot, status: "pr_open" })).toEqual({ label: "PR #12 열림", tone: "purple" });
    expect(botStatusBadge({ ...bot, status: "merged" })).toEqual({ label: "반영됨", tone: "green" });
  });

  it("새 봇 · 수정됨만 PR로 보낼 수 있다", () => {
    expect(isBotPending({ ...bot, status: "draft" })).toBe(true);
    expect(isBotPending({ ...bot, status: "modified" })).toBe(true);
    expect(isBotPending({ ...bot, status: "pr_open" })).toBe(false);
    expect(isBotPending({ ...bot, status: "merged" })).toBe(false);
  });
});

describe("ragStatusBadge", () => {
  const rag = { ...mockRags[0], prNumber: 7 };

  it("명세서의 RAG 상태마다 배지 글자와 색을 정한다", () => {
    expect(ragStatusBadge({ ...rag, status: "draft" })).toEqual({ label: "PR 만들기 전", tone: "gray" });
    expect(ragStatusBadge({ ...rag, status: "pr_open" })).toEqual({ label: "PR #7 열림", tone: "purple" });
    expect(ragStatusBadge({ ...rag, status: "changes_pending" })).toEqual({ label: "변경 PR 대기", tone: "amber" });
    expect(ragStatusBadge({ ...rag, status: "merged" })).toEqual({ label: "머지됨", tone: "green" });
    expect(ragStatusBadge({ ...rag, status: "failed" })).toEqual({ label: "PR 실패", tone: "red" });
  });
});
