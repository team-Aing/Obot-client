import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyAdminStats, emptyClaudeUsage, mockAdminStats } from "../mocks";
import { getAdminStats, getClaudeUsage } from "./admin";

describe("admin api (mock)", () => {
  it("현황 목업은 기본이 모두 0이고 최근 목록도 비어 있다", async () => {
    for (const period of ["all", "30d", "7d"] as const) {
      expect(await getAdminStats(period)).toEqual(emptyAdminStats);
    }
    expect(emptyAdminStats).toMatchObject({ userCount: 0, ragCount: 0, documentCount: 0, botCount: 0, prCount: 0, embedTokenCount: 0 });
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

// NEXT_PUBLIC_MOCK_SCENARIO=sample: 예시 숫자 (client 의 MOCK_SAMPLE 은 불러올 때 정해지므로 모듈을 다시 읽는다)
describe("admin api (mock · sample)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function loadSample() {
    vi.stubEnv("NEXT_PUBLIC_MOCK_SCENARIO", "sample");
    vi.resetModules();
    // 목업의 만든 시각은 불러올 때 정해지므로 mocks 도 같이 다시 읽은 것과 비교한다
    return { ...(await import("./admin")), mocks: await import("../mocks") };
  }

  it("전체 기간은 누적 현황을 그대로 돌려준다", async () => {
    const { getAdminStats: get, mocks } = await loadSample();
    expect(await get("all")).toEqual(mocks.mockAdminStats);
  });

  it("7일은 그 안에 만든 RAG · 봇만 남긴다", async () => {
    const { getAdminStats: get } = await loadSample();
    const stats = await get("7d");
    expect(stats.recentRags.length).toBe(4);
    expect(stats.userCount).toBeLessThan(mockAdminStats.userCount);
  });

  it("Claude 사용량은 요청서 예시 숫자", async () => {
    const { getClaudeUsage: get } = await loadSample();
    expect((await get("30d")).estimatedCostUsd).toBe(1.14);
  });
});
