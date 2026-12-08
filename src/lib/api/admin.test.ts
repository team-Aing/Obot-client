import { describe, expect, it } from "vitest";
import { mockAdminStats } from "../mocks";
import { getAdminStats } from "./admin";

describe("admin api (mock)", () => {
  it("전체 기간은 누적 현황을 그대로 돌려준다", async () => {
    expect(await getAdminStats("all")).toEqual(mockAdminStats);
  });

  it("7일은 그 안에 만든 RAG · 봇만 남긴다", async () => {
    const stats = await getAdminStats("7d");
    expect(stats.recentRags.length).toBe(4);
    expect(stats.userCount).toBeLessThan(mockAdminStats.userCount);
  });
});
