import { mockAdminStats } from "../mocks";
import type { AdminPeriod, AdminStats, EmbeddingKind } from "../types";
import { USE_MOCK, apiFetch } from "./client";

// 명세서: GET /admin/stats?period= · GET /admin/recent?limit=. 표에서 잘려 안 보이는 필드 이름은 백엔드 확인 필요
interface RawStats {
  users: number;
  rags: number;
  documents: number;
  bots: number;
  pullRequests: number;
  embedTokens: number;
}

interface RawRecent {
  rags: { ragId: string; name: string; user: string; documentCount: number; embeddingMode: EmbeddingKind; createdAt: string }[];
  bots: { botId: string; name: string; user: string; ragName: string; createdAt: string }[];
}

const RECENT_LIMIT = 10;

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
  const [stats, recent] = await Promise.all([
    apiFetch<RawStats>(`/admin/stats?period=${period}`),
    apiFetch<RawRecent>(`/admin/recent?limit=${RECENT_LIMIT}`),
  ]);
  return {
    userCount: stats.users,
    ragCount: stats.rags,
    documentCount: stats.documents,
    botCount: stats.bots,
    prCount: stats.pullRequests,
    embedTokenCount: stats.embedTokens,
    recentRags: recent.rags.map((r) => ({
      id: r.ragId,
      name: r.name,
      owner: r.user,
      documentCount: r.documentCount,
      embedding: r.embeddingMode,
      createdAt: r.createdAt,
    })),
    recentBots: recent.bots.map((b) => ({ id: b.botId, name: b.name, owner: b.user, ragName: b.ragName, createdAt: b.createdAt })),
  };
}
