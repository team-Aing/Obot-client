// API 나오기 전 가짜 데이터. lib/api/* 함수 안에서만 사용.
// RAG · 레포 · 봇 예시는 NEXT_PUBLIC_MOCK_SCENARIO=sample 일 때만 보인다 (api/client.ts).
import type { AdminContent, AdminFailure, AdminKey, AdminStats, AdminUser, Bot, ClaudeUsage, Rag, Repo, User, UserSettings } from "./types";

export const mockUser: User = {
  id: "u_1",
  name: "obot-user",
  avatarUrl: "",
  role: "admin",
};

export const mockSettings: UserSettings = {
  github: [
    { login: "acme", repoCount: 3, url: "https://github.com/settings/installations" },
    { login: "obot-user", repoCount: 1, url: "https://github.com/settings/installations" },
  ],
  defaults: { embedding: "Voyage", llm: "Claude", branchName: "obot/setup" },
  counts: { rags: 3, documents: 6, bots: 3 },
};

// 방금 가입한 사용자 (Figma "설정 · 처음")
export const mockNewUserSettings: UserSettings = {
  github: [],
  defaults: { embedding: "OBot", llm: "Claude", branchName: "obot/setup" },
  counts: { rags: 0, documents: 0, bots: 0 },
};

export const mockRags: Rag[] = [
  {
    id: "rag_1",
    name: "상품 안내",
    repo: "acme/shop-api",
    branch: "main",
    embedding: "obot",
    documents: [
      { id: "doc_1", name: "상품 목록", slug: "products", fileName: "products.csv", recordCount: 128 },
      { id: "doc_2", name: "자주 묻는 질문", slug: "faq", fileName: "faq_v2.json", recordCount: 31, replaced: true },
      { id: "doc_3", name: "배송 정책", slug: "shipping", fileName: "shipping.jsonl", recordCount: 12 },
    ],
    status: "pr_open",
    prNumber: 12,
    embedKeyMasked: "obk_live_8f2c••••••••a91f",
    createdAt: "2026-11-20T09:00:00Z",
  },
  {
    id: "rag_2",
    name: "침수 정보",
    repo: "acme/Flooding-AI-V2",
    branch: "main",
    embedding: "user",
    documents: [
      { id: "doc_4", name: "침수 기록", slug: "flood", fileName: "flood.csv", recordCount: 54 },
    ],
    status: "merged",
    prNumber: 3,
    embedKeyMasked: "obk_live_1b7e••••••••c03d",
    createdAt: "2026-11-12T09:00:00Z",
  },
  {
    id: "rag_3",
    name: "사내 규정",
    repo: "acme/hr-api",
    branch: "main",
    embedding: "obot",
    documents: [
      { id: "doc_5", name: "휴가 규정", slug: "leave", fileName: "leave.json", recordCount: 20 },
      { id: "doc_6", name: "복지 안내", slug: "welfare", fileName: "welfare.csv", recordCount: 15 },
    ],
    status: "changes_pending",
    prNumber: 7,
    embedKeyMasked: "obk_live_5d91••••••••7e22",
    createdAt: "2026-11-05T09:00:00Z",
  },
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const mockRepos: Repo[] = [
  { fullName: "acme/shop-api", language: "Python", hasApp: true, isPrivate: true, pushedAt: hoursAgo(2), defaultBranch: "main", lastUsed: true },
  { fullName: "acme/Flooding-AI-V2", language: "Python", hasApp: true, isPrivate: true, pushedAt: hoursAgo(72), defaultBranch: "main" },
  { fullName: "obot-user/side-project", language: "Python", hasApp: false, isPrivate: true, pushedAt: hoursAgo(24 * 7), defaultBranch: "main" },
];

// 레포마다 이미 있는 브랜치 (PR 실패 화면 확인용)
export const mockRepoBranches: Record<string, string[]> = {
  "acme/shop-api": ["main", "develop"],
  "acme/Flooding-AI-V2": ["main", "obot/sangpum-annae"],
  "obot-user/side-project": ["main"],
};

export const mockBots: Bot[] = [
  {
    id: "bot_1",
    name: "쇼핑 도우미",
    slug: "shopping",
    ragId: "rag_1",
    documentIds: ["doc_1", "doc_2"],
    role: "쇼핑몰 상품 안내 봇이야. 손님이 원하는 조건에 맞는 상품을 추천하고, 가격·재고·배송을 물어보면 문서에 있는 내용으로만 답해 줘.",
    tone: "friendly",
    language: "한국어",
    prompt: [
      '너는 [쇼핑몰 이름]의 상품 안내 도우미 "쇼핑 도우미"야.',
      "",
      "- 손님이 말한 조건(예산, 용도, 사이즈)에 맞는 상품을 2~3개 추천해.",
      "- 가격·재고·배송은 연결된 문서에 있는 내용으로만 답하고, 없으면 모른다고 말해.",
      "- 답에 쓴 상품은 상품명과 가격을 함께 알려줘.",
      "- 친근한 말투로, 한국어로 짧게 답해.",
      "- 상품과 관계없는 질문에는 정중하게 쇼핑 관련 질문을 부탁해.",
    ].join("\n"),
    status: "modified",
    updatedAt: new Date(Date.now() - 3 * 60_000).toISOString(),
  },
  {
    id: "bot_2",
    name: "배송 문의봇",
    slug: "shipping",
    ragId: "rag_1",
    documentIds: ["doc_3"],
    role: "배송 기간과 배송비를 알려 주는 봇이야.",
    tone: "polite",
    language: "한국어",
    prompt: '너는 배송 문의를 돕는 "배송 문의봇"이야.\n\n- 배송 기간과 배송비는 연결된 문서에 있는 내용으로만 답해.',
    status: "pr_open",
    prNumber: 12,
    updatedAt: "2026-11-20T09:00:00Z",
  },
  {
    id: "bot_3",
    name: "침수 알림봇",
    slug: "flood",
    ragId: "rag_2",
    documentIds: ["doc_4"],
    role: "침수 기록을 알려 주는 봇이야.",
    tone: "concise",
    language: "한국어",
    prompt: '너는 침수 기록을 알려 주는 "침수 알림봇"이야.\n\n- 연결된 문서에 있는 기록으로만 간결하게 답해.',
    status: "merged",
    prNumber: 3,
    updatedAt: "2026-11-12T09:00:00Z",
  },
];

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

// 기본 목업: 아직 아무도 쓰지 않은 서비스 (예시 숫자는 NEXT_PUBLIC_MOCK_SCENARIO=sample)
export const emptyAdminStats: AdminStats = {
  userCount: 0,
  ragCount: 0,
  documentCount: 0,
  botCount: 0,
  prCount: 0,
  embedTokenCount: 0,
  recentRags: [],
  recentBots: [],
};

export const mockAdminStats: AdminStats = {
  userCount: 128,
  ragCount: 64,
  documentCount: 212,
  botCount: 31,
  prCount: 97,
  embedTokenCount: 1_284_500,
  recentRags: [
    { id: "rag_1", name: "상품 안내", owner: "acme", documentCount: 3, embedding: "obot", createdAt: minutesAgo(12) },
    { id: "rag_2", name: "침수 정보", owner: "acme", documentCount: 1, embedding: "user", createdAt: minutesAgo(90) },
    { id: "rag_3", name: "사내 규정", owner: "acme", documentCount: 2, embedding: "obot", createdAt: minutesAgo(60 * 26) },
    { id: "rag_4", name: "강의 Q&A", owner: "gsm-lab", documentCount: 4, embedding: "user", createdAt: minutesAgo(60 * 24 * 3) },
  ],
  recentBots: [
    { id: "bot_1", name: "쇼핑 도우미", owner: "acme", ragName: "상품 안내", createdAt: minutesAgo(8) },
    { id: "bot_3", name: "침수 알림봇", owner: "acme", ragName: "침수 정보", createdAt: minutesAgo(70) },
    { id: "bot_4", name: "규정 비서", owner: "acme", ragName: "사내 규정", createdAt: minutesAgo(60 * 30) },
    { id: "bot_5", name: "조교봇", owner: "gsm-lab", ragName: "강의 Q&A", createdAt: minutesAgo(60 * 24 * 4) },
  ],
};

// 기본 목업: 아직 Claude 를 한 번도 부르지 않은 서버 (예산도 설정 안 함)
export const emptyClaudeUsage: ClaudeUsage = {
  period: "30d",
  requests: 0,
  inputTokens: 0,
  outputTokens: 0,
  estimatedCostUsd: 0,
  byPurpose: [],
  daily: [],
  month: { estimatedCostUsd: 0, budgetUsd: null },
  unpricedModels: [],
};

// NEXT_PUBLIC_MOCK_SCENARIO=sample 일 때: 백엔드 요청서의 응답 예시 그대로
export const mockClaudeUsage: ClaudeUsage = {
  period: "30d",
  requests: 42,
  inputTokens: 310000,
  outputTokens: 52000,
  estimatedCostUsd: 1.14,
  byPurpose: [
    { purpose: "fill", requests: 38, inputTokens: 300000, outputTokens: 48000, estimatedCostUsd: 1.08 },
    { purpose: "prompt_draft", requests: 4, inputTokens: 10000, outputTokens: 4000, estimatedCostUsd: 0.06 },
  ],
  daily: [{ day: "2026-12-20", requests: 5, inputTokens: 40000, outputTokens: 6000, estimatedCostUsd: 0.14 }],
  month: { estimatedCostUsd: 0.92, budgetUsd: 20 },
  unpricedModels: [],
};

const days = (n: number) => minutesAgo(60 * 24 * n);

// 관리자 화면 예시 (시안 obot-admin-mockup-v2 의 이름 그대로)
const adminUser = (login: string, botCount: number, ragCount: number, joinedDaysAgo: number, reason: string | null = null): AdminUser => ({
  userId: `u_${login}`,
  login,
  name: login,
  avatarUrl: null,
  role: "user",
  botCount,
  ragCount,
  createdAt: days(joinedDaysAgo),
  suspendedAt: reason && days(1),
  suspendedReason: reason,
});

export const mockAdminUsers: AdminUser[] = [
  adminUser("haneul-dev", 3, 2, 12),
  adminUser("minji-lab", 1, 1, 9),
  adminUser("spam-tester9", 3, 3, 3, "광고성 봇을 반복해서 생성"),
  adminUser("jun-school", 0, 1, 1),
  { ...adminUser("admin-01", 0, 0, 20), role: "admin" },
];

const adminBot = { type: "bot", documentCount: null, botCount: null } as const;
const adminRag = { type: "rag", ragName: null, deletesData: false } as const;
export const mockAdminContents: AdminContent[] = [
  { ...adminBot, id: "bot_meal", name: "급식 도우미", user: "haneul-dev", ragName: "학교 급식 안내", status: "merged", deletesData: false, createdAt: days(1) },
  { ...adminBot, id: "bot_coupon", name: "무료 쿠폰 받기", user: "spam-tester9", ragName: "쿠폰 목록", status: "pr_open", deletesData: true, createdAt: days(2) },
  { ...adminRag, id: "rag_coupon", name: "쿠폰 목록", user: "spam-tester9", documentCount: 1, botCount: 1, status: "pr_open", createdAt: days(2) },
  { ...adminRag, id: "rag_draft", name: null, user: "jun-school", documentCount: 2, botCount: 0, status: "draft", createdAt: minutesAgo(180) },
];

export const mockAdminKeys: AdminKey[] = [
  { keyId: "key_1", kind: "embed", prefix: "obk_7Qf2", user: "haneul-dev", ragName: "학교 급식 안내", createdAt: days(10), lastUsedAt: minutesAgo(3), revokedAt: null },
  { keyId: "key_2", kind: "llm", prefix: "obk_llm_m4Xa", user: "haneul-dev", ragName: "학교 급식 안내", createdAt: days(10), lastUsedAt: minutesAgo(3), revokedAt: null },
  { keyId: "key_3", kind: "embed", prefix: "obk_9sKe", user: "minji-lab", ragName: "논문 요약 모음", createdAt: days(8), lastUsedAt: days(1), revokedAt: null },
  { keyId: "key_4", kind: "embed", prefix: "obk_Lw81", user: "jun-school", ragName: null, createdAt: days(1), lastUsedAt: null, revokedAt: null },
];

export const mockAdminFailures: AdminFailure[] = [
  { failureId: "f_1", kind: "pull_request", user: "haneul-dev", target: "학교 급식 안내", code: "LLM_ERROR", message: "Claude 응답을 받지 못했어요", createdAt: minutesAgo(25) },
  { failureId: "f_2", kind: "upload", user: "jun-school", target: "members.csv", code: "FILE_TOO_LARGE", message: "파일이 50MB를 넘어요", createdAt: minutesAgo(200) },
  { failureId: "f_3", kind: "embedding", user: "minji-lab", target: "논문 요약 모음", code: "EMBEDDING_ERROR", message: "임베딩 서버가 응답하지 않았어요", createdAt: days(1) },
  { failureId: "f_4", kind: "upload", user: "minji-lab", target: "notes.json", code: "INVALID_FILE", message: "JSON 형식이 올바르지 않아요", createdAt: days(1) },
];
