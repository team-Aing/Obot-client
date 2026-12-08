// 로그인, 설정
import { mockSettings, mockUser } from "../mocks";
import type { User, UserSettings } from "../types";
import { USE_MOCK, apiFetch } from "./client";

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
  if (USE_MOCK) return mockSettings;
  return apiFetch<UserSettings>("/users/me/settings");
}

export async function updateSettings(
  settings: Partial<UserSettings>,
): Promise<UserSettings> {
  if (USE_MOCK) return { ...mockSettings, ...settings };
  return apiFetch<UserSettings>("/users/me/settings", {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
}

export async function logout(): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch<void>("/auth/logout", { method: "POST" });
}
