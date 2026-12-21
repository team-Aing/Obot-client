import { describe, expect, it } from "vitest";
import { mockAdminStats, mockClaudeUsage } from "../mocks";
import { getAdminStats, getClaudeUsage } from "./admin";

describe("admin api (mock)", () => {
  it("전체 기간은 누적 현황을 그대로 돌려준다", async () => {
    expect(await getAdminStats("all")).toEqual(mockAdminStats);
  });

  it("7일은 그 안에 만든 RAG · 봇만 남긴다", async () => {
    const stats = await getAdminStats("7d");
    expect(stats.recentRags.length).toBe(4);
    expect(stats.userCount).toBeLessThan(mockAdminStats.userCount);
  });

  it("Claude 사용량 목업은 고른 기간을 period 로 돌려준다 (차트가 기간 선택과 맞게)", async () => {
    expect((await getClaudeUsage("all")).period).toBe("all");
    expect((await getClaudeUsage("7d")).period).toBe("7d");
  });

  it("Claude 사용량 목업은 요청서 예시를 그대로 돌려준다", async () => {
    expect(await getClaudeUsage("30d")).toEqual(mockClaudeUsage); // 기본 목업은 30d
    expect(mockClaudeUsage.estimatedCostUsd).toBe(1.14);
    expect(mockClaudeUsage.month).toEqual({ estimatedCostUsd: 0.92, budgetUsd: 20 });
  });
});
