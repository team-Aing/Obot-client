import { emptyAdminStats, emptyClaudeUsage, mockAdminStats, mockClaudeUsage } from "../mocks";
import type { AdminPeriod, AdminStats, ClaudeUsage, EmbeddingKind } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch } from "./client";

// 명세서: GET /admin/stats?period= · GET /admin/recent?limit= · GET /admin/claude-usage?period= (F-16, #45)
interface RawStats {
  users: number;
  rags: number;
  documents: number;
  bots: number;
  pullRequests: number;
  embeddingTokens: number;
}

// 최근 목록에는 id 가 없다: 화면 key 용으로 순서를 붙인다
interface RawRecent {
  rags: { name: string; user: string; documentCount: number; embeddingMode: EmbeddingKind; createdAt: string }[];
  bots: { name: string; user: string; ragName: string; createdAt: string }[];
}

const RECENT_LIMIT = 50; // 서버가 한 번에 주는 최대 (Obot-Server app/routers/admin.py)

const DAYS: Record<AdminPeriod, number | null> = { "7d": 7, "30d": 30, all: null };

export async function getAdminStats(period: AdminPeriod = "all"): Promise<AdminStats> {
  if (USE_MOCK) {
    if (!MOCK_SAMPLE) return emptyAdminStats; // 목업 기본은 모두 0 (예시 숫자는 sample 시나리오)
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
    embedTokenCount: stats.embeddingTokens,
    recentRags: recent.rags.map((r, i) => ({
      id: `recent_rag_${i}`,
      name: r.name,
      owner: r.user,
      documentCount: r.documentCount,
      embedding: r.embeddingMode,
      createdAt: r.createdAt,
    })),
    recentBots: recent.bots.map((b, i) => ({ id: `recent_bot_${i}`, name: b.name, owner: b.user, ragName: b.ragName, createdAt: b.createdAt })),
  };
}

// Claude 사용량 · 예상 비용. 키 이름은 client 가 camelCase 로 바꾼다
export async function getClaudeUsage(period: AdminPeriod = "30d"): Promise<ClaudeUsage> {
  // 목업: 기본은 모두 0, sample 시나리오면 예시 숫자. 기간은 고른 값으로 (차트 기간이 선택과 맞게)
  if (USE_MOCK) return { ...(MOCK_SAMPLE ? mockClaudeUsage : emptyClaudeUsage), period };
  return apiFetch<ClaudeUsage>(`/admin/claude-usage?period=${period}`);
}
