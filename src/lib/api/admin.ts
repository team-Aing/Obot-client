import {
  emptyAdminStats,
  emptyClaudeUsage,
  mockAdminContents,
  mockAdminFailures,
  mockAdminKeys,
  mockAdminStats,
  mockAdminUsers,
  mockClaudeUsage,
} from "../mocks";
import type { AdminContent, AdminFailure, AdminKey, AdminPage, AdminPeriod, AdminStats, AdminUser, ClaudeUsage, EmbeddingKind } from "../types";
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

// ── 관리 목록: GET ?q=&limit=&offset= + 거르기 → { items, total } ──
export interface AdminQuery<F extends string> {
  filter: F;
  q?: string;
  offset?: number;
}
export type AdminUserFilter = "all" | "active" | "suspended";
export type AdminContentFilter = "all" | AdminContent["type"];
export type AdminKeyFilter = "all" | AdminKey["kind"];
export type AdminFailureFilter = "all" | AdminFailure["kind"];

const PAGE_SIZE = 50;

// 목업: 서버가 하는 거르기 · 찾기 · 나누기를 예시 데이터에 똑같이 한다
function mockPage<T>(rows: T[], { q = "", offset = 0 }: AdminQuery<string>, keep: (row: T) => boolean, text: (row: T) => string): AdminPage<T> {
  const found = (MOCK_SAMPLE ? rows : []).filter((row) => keep(row) && text(row).toLowerCase().includes(q.toLowerCase()));
  return { items: found.slice(offset, offset + PAGE_SIZE), total: found.length };
}

function getPage<T>(path: string, filterName: string, { filter, q = "", offset = 0 }: AdminQuery<string>) {
  const params = new URLSearchParams({ [filterName]: filter, q, limit: String(PAGE_SIZE), offset: String(offset) });
  return apiFetch<AdminPage<T>>(`${path}?${params}`);
}

export async function getAdminUsers(query: AdminQuery<AdminUserFilter>): Promise<AdminPage<AdminUser>> {
  if (USE_MOCK)
    return mockPage(
      mockAdminUsers,
      query,
      (u) => query.filter === "all" || (query.filter === "suspended") === Boolean(u.suspendedAt),
      (u) => `${u.login} ${u.name}`,
    );
  return getPage("/admin/users", "status", query);
}

export async function getAdminContents(query: AdminQuery<AdminContentFilter>): Promise<AdminPage<AdminContent>> {
  if (USE_MOCK)
    return mockPage(mockAdminContents, query, (c) => query.filter === "all" || query.filter === c.type, (c) => `${c.name ?? ""} ${c.user}`);
  return getPage("/admin/contents", "type", query);
}

export async function getAdminKeys(query: AdminQuery<AdminKeyFilter>): Promise<AdminPage<AdminKey>> {
  if (USE_MOCK)
    return mockPage(mockAdminKeys, query, (k) => query.filter === "all" || query.filter === k.kind, (k) => `${k.prefix} ${k.user} ${k.ragName ?? ""}`);
  return getPage("/admin/keys", "kind", query);
}

export async function getAdminFailures(query: AdminQuery<AdminFailureFilter>): Promise<AdminPage<AdminFailure>> {
  if (USE_MOCK)
    return mockPage(
      mockAdminFailures,
      query,
      (f) => query.filter === "all" || query.filter === f.kind,
      (f) => `${f.user} ${f.target ?? ""} ${f.message} ${f.code}`,
    );
  return getPage("/admin/failures", "kind", query);
}

export const ADMIN_REASON_MAX = 255;

async function change(path: string, method: "POST" | "DELETE", json?: unknown): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch(path, { method, json });
}

/** 정지하면 그 사용자는 바로 OBot 을 쓸 수 없고 키도 멈춘다. 이유는 그 사용자에게 보인다 */
export const suspendUser = (userId: string, reason: string) => change(`/admin/users/${userId}/suspend`, "POST", { reason });
export const unsuspendUser = (userId: string) => change(`/admin/users/${userId}/unsuspend`, "POST");
export const revokeAdminKey = (keyId: string, reason: string) => change(`/admin/keys/${keyId}/revoke`, "POST", { reason });
/** withData: 마지막 봇이라 데이터까지 지운다고 알렸을 때만 true. 알리지 않은 마지막 봇은 서버가 409 로 막는다 */
export const deleteAdminContent = (type: AdminContent["type"], id: string, withData: boolean) =>
  change(`/admin/${type}s/${id}${withData ? "?with_data=true" : ""}`, "DELETE");
