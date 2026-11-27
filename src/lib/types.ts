// 백엔드 응답 타입. 백엔드가 OpenAPI 문서를 제공하면 openapi-typescript 로 자동 생성으로 교체.

export type Role = "user" | "admin";

export interface User {
  id: string;
  name: string;
  avatarUrl: string;
  role: Role;
}

export type Theme = "light" | "dark" | "system";
export type Tone = "formal" | "casual";

export interface UserSettings {
  theme: Theme;
  tone: Tone;
}

export type RagStatus = "open" | "replaced" | "merged";

export interface Rag {
  id: string;
  name: string;
  repo: string; // PR 대상 저장소 (owner/name)
  embeddingModel: string;
  documentCount: number;
  status: RagStatus;
  createdAt: string;
}

export interface Bot {
  id: string;
  name: string;
  ragId: string;
  tone: Tone;
  createdAt: string;
}

export interface AdminStats {
  userCount: number;
  ragCount: number;
  botCount: number;
}
