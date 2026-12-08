import { mockAdminStats } from "../mocks";
import type { AdminPeriod, AdminStats } from "../types";
import { USE_MOCK, apiFetch } from "./client";

const DAYS: Record<AdminPeriod, number | null> = { "7d": 7, "30d": 30, all: null };

export async function getAdminStats(period: AdminPeriod = "all"): Promise<AdminStats> {
  if (USE_MOCK) {
    const days = DAYS[period];
    if (days === null) return mockAdminStats;
    // 목업: 기간이 짧을수록 숫자를 줄이고, 최근 목록은 기간 안에 만든 것만 남긴다
    const since = Date.now() - days * 86_400_000;
    const ratio = days / 90;
    const scale = (n: number) => Math.round(n * ratio);
    return {
      userCount: scale(mockAdminStats.userCount),
      ragCount: scale(mockAdminStats.ragCount),
      documentCount: scale(mockAdminStats.documentCount),
      botCount: scale(mockAdminStats.botCount),
      prCount: scale(mockAdminStats.prCount),
      embedTokenCount: scale(mockAdminStats.embedTokenCount),
      recentRags: mockAdminStats.recentRags.filter((r) => Date.parse(r.createdAt) >= since),
      recentBots: mockAdminStats.recentBots.filter((b) => Date.parse(b.createdAt) >= since),
    };
  }
  return apiFetch<AdminStats>(`/admin/stats?period=${period}`);
}
