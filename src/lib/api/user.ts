// 로그인, 설정
import { mockSettings, mockUser } from "../mocks";
import { SESSION_COOKIE } from "../session";
import type { User, UserSettings } from "../types";
import { USE_MOCK, apiFetch } from "./client";

export type OAuthProvider = "github" | "datagsm";

/** OAuth 시작 URL. 인증이 끝나면 /signup 으로 돌아와 계정을 확인한다 */
export function getLoginUrl(provider: OAuthProvider): string {
  if (USE_MOCK) return "/signup";
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  return `${base}/auth/${provider}?redirect=/signup`;
}

/**
 * GitHub 인증 후 OBot 계정을 만들거나 찾는다.
 * isNewUser 면 가입 완료 화면(/welcome), 아니면 바로 /rags 로 보낸다
 */
export async function completeSignup(): Promise<{ isNewUser: boolean }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 0));
    // 목업에는 백엔드가 없어서 세션 쿠키를 여기서 만든다
    if (typeof document !== "undefined") document.cookie = `${SESSION_COOKIE}=mock; path=/`;
    return { isNewUser: true };
  }
  return apiFetch<{ isNewUser: boolean }>("/auth/signup", { method: "POST" });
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
