// API 나오기 전 가짜 데이터. lib/api/* 함수 안에서만 사용.
import type { AdminStats, Bot, Rag, User, UserSettings } from "./types";

export const mockUser: User = {
  id: "u_1",
  name: "obot-user",
  avatarUrl: "",
  role: "admin",
};

export const mockSettings: UserSettings = { theme: "system", tone: "formal" };

export const mockRags: Rag[] = [
  {
    id: "rag_1",
    name: "사내 위키",
    repo: "obot/wiki",
    embeddingModel: "text-embedding-3-small",
    documentCount: 42,
    status: "open",
    createdAt: "2026-11-20T09:00:00Z",
  },
  {
    id: "rag_2",
    name: "API 문서",
    repo: "obot/api-docs",
    embeddingModel: "text-embedding-3-small",
    documentCount: 17,
    status: "merged",
    createdAt: "2026-11-12T09:00:00Z",
  },
];

export const mockBots: Bot[] = [
  {
    id: "bot_1",
    name: "위키 도우미",
    ragId: "rag_1",
    tone: "casual",
    createdAt: "2026-11-21T09:00:00Z",
  },
];

export const mockAdminStats: AdminStats = {
  userCount: 128,
  ragCount: 64,
  botCount: 31,
};
