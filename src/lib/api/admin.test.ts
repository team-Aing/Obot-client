import { describe, expect, it } from "vitest";
import { emptyClaudeUsage, mockAdminStats } from "../mocks";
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

  it("Claude 사용량 목업은 기본이 모두 0이고, 고른 기간을 period 로 돌려준다", async () => {
    const usage = await getClaudeUsage("7d");
    expect(usage).toEqual({ ...emptyClaudeUsage, period: "7d" });
    expect(usage.requests).toBe(0);
    expect(usage.estimatedCostUsd).toBe(0);
    expect(usage.daily).toEqual([]);
    expect(usage.byPurpose).toEqual([]);
    expect(usage.month.estimatedCostUsd).toBe(0);
  });
});
