// 백엔드 응답 타입. 백엔드가 OpenAPI 문서를 제공하면 openapi-typescript 로 자동 생성으로 교체.

export type Role = "user" | "admin";

export interface User {
  id: string;
  name: string;
  avatarUrl: string;
  githubLogin?: string;
  role: Role;
}

export type Theme = "light" | "dark" | "system";
export type Tone = "formal" | "casual";

// Figma 설정: 새 봇 기본값
export interface BotDefaults {
  embedding: "OBot" | "Voyage" | "OpenAI";
  llm: "Claude" | "GPT" | "OBot"; // OBot = OBot LLM (무료)
  branchName: string;
}

export interface UserSettings {
  github: { login: string; repoCount: number; url: string }[];
  defaults: BotDefaults;
  // 계정 삭제 확인 창에 보여 줄 개수
  counts: { rags: number; documents: number; bots: number };
}

// API 명세서 상태값. changes_pending = 변경 PR 대기
export type RagStatus = "draft" | "pr_open" | "changes_pending" | "merged" | "failed";
// OBot 임베딩(무료) · 내 임베딩 API (명세서: obot · user)
export type EmbeddingKind = "obot" | "user";
// 서버가 문서를 처리하는 상태 (명세서: processing · ok · error)
export type DocumentStatus = "processing" | "ok" | "error";

export interface RagDocument {
  id: string;
  name: string; // 문서 이름 (예: 상품 목록)
  slug: string; // 챗봇 API 주소에 쓰임: /obot/rag/{slug}/chat
  fileName: string;
  recordCount: number;
  status?: DocumentStatus;
  replaced?: boolean; // 교체됐지만 아직 PR로 안 보낸 문서
}

export interface Rag {
  id: string;
  name: string;
  repo: string; // PR 대상 저장소 (owner/name)
  branch: string;
  embedding: EmbeddingKind;
  documents: RagDocument[];
  status: RagStatus;
  prNumber: number;
  embedKeyMasked: string;
  createdAt: string;
  documentCount?: number; // 실제 API 목록(GET /rags)은 문서 배열 없이 개수만 준다
}

// RAG 만들기 3단계: PR 을 받을 내 GitHub 레포
export interface Repo {
  fullName: string; // owner/name
  language: string;
  hasApp: boolean; // FastAPI 앱을 찾았는지 (라우터 자동 연결 가능 여부)
  appPath?: string; // FastAPI 앱이 있는 파일 (예: app/main.py)
  isPrivate?: boolean; // false 면 공개 레포: PR 에 들어가는 문서 내용이 그대로 공개된다
  pushedAt: string;
  defaultBranch: string;
  usedBy?: { ragId: string; name: string }; // 이미 이 레포를 쓰는 RAG: 레포 하나에는 RAG 하나만 연결된다
  lastUsed?: boolean; // 지난번 RAG 를 이 레포로 만들었으면 true (다시 방문 때 미리 고름)
}

export type PrFileTag = "고정 템플릿" | "자동 생성" | "키 이름만" | "라우터 2줄" | "패키지 추가";

// 명세서 PR 상태 응답에는 제목 · 늘고 줄어든 줄 수가 없다: 받으면 보여 준다
export interface PullRequestSummary {
  number: number;
  title?: string;
  url: string;
  head: string;
  base: string;
  files: { path: string; tag: PrFileTag }[];
  additions?: number;
  deletions?: number;
  mergeable: boolean;
}

// 봇 말투 (Figma 봇 만들기: 친근하게 · 정중하게 · 간결하게)
export type BotTone = "friendly" | "polite" | "concise";
// API 명세서 상태값: 새 봇 · PR 대기 / 수정됨 · PR 대기 / PR 열림 / 반영됨 (배지 글자는 lib/status.ts)
export type BotStatus = "draft" | "modified" | "pr_open" | "merged";

export interface Bot {
  id: string;
  name: string;
  slug: string; // 챗봇 API 주소: /obot/bots/{slug}/chat
  ragId: string;
  documentIds: string[];
  role: string; // 사용자가 적은 역할
  tone: BotTone;
  language: string;
  prompt: string; // AI가 다듬은 시스템 프롬프트
  status: BotStatus;
  prNumber?: number;
  updatedAt: string;
  // 실제 API 목록(GET /bots)에만 있는 값: rag_id · doc_ids 대신 이름을 바로 준다
  ragName?: string;
  documentNames?: string[];
  repo?: string;
}

export type AdminPeriod = "7d" | "30d" | "all";

// Figma "관리자" 서비스 현황
export interface AdminStats {
  userCount: number;
  ragCount: number;
  documentCount: number;
  botCount: number;
  prCount: number;
  embedTokenCount: number; // 임베딩 사용량 (토큰)
  recentRags: { id: string; name: string; owner: string; documentCount: number; embedding: EmbeddingKind; createdAt: string }[];
  recentBots: { id: string; name: string; owner: string; ragName: string; createdAt: string }[];
}

// GET /admin/claude-usage: OBot 이 Claude 를 부른 양과 예상 비용 (토큰 × 공시 단가, 실제 청구 금액 아님)
export interface ClaudeUsageRow {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
}

export interface ClaudeUsage extends ClaudeUsageRow {
  period: AdminPeriod;
  byPurpose: (ClaudeUsageRow & { purpose: string })[]; // 쓴 적 있는 용도만
  daily: (ClaudeUsageRow & { day: string })[]; // UTC 날짜, 오래된 날부터. 안 쓴 날은 빠져 있다
  month: { estimatedCostUsd: number; budgetUsd: number | null }; // 이번 달(UTC), 기간과 상관없음
  unpricedModels: string[]; // 단가를 몰라 비용 0으로 계산한 모델
}

// 관리자 목록 (사용자 · 봇과 데이터 · 키 · 실패 기록): 필드 이름은 API 그대로 camelCase 로만 바꾼 것
export interface AdminPage<T> {
  items: T[];
  total: number; // 거르고 찾은 결과 전체 개수
}

export interface AdminUser {
  userId: string;
  login: string | null;
  name: string;
  avatarUrl: string | null;
  role: Role;
  botCount: number;
  ragCount: number;
  createdAt: string;
  suspendedAt: string | null; // null = 정상
  suspendedReason: string | null;
}

export interface AdminContent {
  type: "bot" | "rag";
  id: string;
  name: string | null; // 이름을 정하기 전의 데이터는 null
  user: string;
  ragName: string | null; // 봇이 쓰는 데이터
  documentCount: number | null;
  botCount: number | null; // 데이터에 연결된 봇
  status: string;
  deletesData: boolean; // 마지막 봇이라 지우면 데이터도 함께 지워진다
  createdAt: string;
}

export interface AdminKey {
  keyId: string;
  prefix: string; // 앞자리만. 전체 값은 관리자에게도 주지 않는다
  kind: "embed" | "llm";
  user: string;
  ragName: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface AdminFailure {
  failureId: string;
  kind: "upload" | "embedding" | "pull_request";
  user: string;
  target: string | null; // 파일이나 데이터 이름
  code: string;
  message: string;
  createdAt: string;
}
