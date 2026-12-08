// 로그인, 설정
import { mockNewUserSettings, mockSettings, mockUser } from "../mocks";
import type { BotDefaults, User, UserSettings } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch } from "./client";

export type OAuthProvider = "github" | "datagsm";

/** OAuth 시작 URL. 콜백 후 이동 경로는 /rags */
export function getLoginUrl(provider: OAuthProvider): string {
  if (USE_MOCK) return "/api/mock-login"; // 세션 쿠키를 만들고 /rags 로 보낸다
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  return `${base}/auth/${provider}?redirect=/rags`;
}

export async function getMe(): Promise<User> {
  if (USE_MOCK) return mockUser;
  return apiFetch<User>("/users/me");
}

export async function getSettings(): Promise<UserSettings> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockSettings : mockNewUserSettings;
  return apiFetch<UserSettings>("/users/me/settings");
}

export async function updateBotDefaults(patch: Partial<BotDefaults>): Promise<BotDefaults> {
  if (USE_MOCK) return { ...mockSettings.defaults, ...patch };
  return apiFetch<BotDefaults>("/users/me/settings/defaults", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

/** 레포별 OBot 임베딩 토큰 다시 발급. 이전 토큰은 바로 멈춘다 */
export async function reissueEmbedToken(repo: string): Promise<{ token: string; masked: string }> {
  if (USE_MOCK) {
    const hex = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    const token = `obot_${hex}`;
    return { token, masked: `obot_••••••••${token.slice(-4)}` };
  }
  return apiFetch(`/users/me/embed-tokens/${repo}`, { method: "POST" });
}

export async function deleteAccount(): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch<void>("/users/me", { method: "DELETE" });
}

/** GitHub App 설치 · 계정 추가 */
export const GITHUB_APP_INSTALL_URL = "https://github.com/apps/obot/installations/new";

export async function logout(): Promise<void> {
  if (USE_MOCK) {
    // 목업 세션 쿠키는 httpOnly 라 서버(/api/mock-login)에서 지운다
    await fetch("/api/mock-login", { method: "DELETE" });
    return;
  }
  await apiFetch<void>("/auth/logout", { method: "POST" });
}
