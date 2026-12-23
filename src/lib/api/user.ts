// 로그인, 설정
import { mockNewUserSettings, mockSettings, mockUser } from "../mocks";
import { SESSION_COOKIE, SUSPENDED_CODE } from "../session";
import type { BotDefaults, User, UserSettings } from "../types";
import { ApiError, MOCK_SAMPLE, USE_MOCK, apiFetch, apiFetchOrNull, apiUrl } from "./client";

export type OAuthProvider = "github";

/**
 * OAuth 시작 URL. 목업은 /signup 에서 가짜 세션을 만든다.
 * 실제 API 는 콜백(/auth/{provider}/callback)이 세션 쿠키를 붙여 첫 가입이면 /welcome, 아니면 메인(/)으로 보낸다
 */
export function getLoginUrl(provider: OAuthProvider): string {
  if (USE_MOCK) return "/signup";
  return apiUrl(`/auth/${provider}/login`);
}

/**
 * 목업 전용: 가입 화면(/signup)에서 세션을 만들고 새 사용자인지 알려 준다.
 * 실제 API 에는 가입 호출이 없다 (콜백이 계정을 만들고 바로 /welcome 으로 보낸다)
 */
export async function completeSignup(): Promise<{ isNewUser: boolean }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 0));
    // 목업에는 백엔드가 없어서 세션 쿠키를 여기서 만든다
    if (typeof document !== "undefined") document.cookie = `${SESSION_COOKIE}=mock; path=/`;
    return { isNewUser: true };
  }
  throw new Error("실제 API 는 로그인 콜백이 가입까지 처리해요");
}

interface RawMe {
  userId: string;
  githubLogin: string;
  name?: string;
  avatarUrl?: string;
  role?: User["role"];
}

export async function getMe(): Promise<User> {
  if (USE_MOCK) return mockUser;
  const me = await apiFetch<RawMe>("/users/me");
  return { id: me.userId, name: me.name ?? me.githubLogin, avatarUrl: me.avatarUrl ?? "", githubLogin: me.githubLogin, role: me.role ?? "user" };
}

/** 정지된 계정이면 서버가 준 안내 문구, 아니면 null. 정지 안내 화면에서만 쓴다: 여기서 또 이동하면 끝없이 돈다 */
export async function getSuspensionMessage(): Promise<string | null> {
  if (USE_MOCK) return MOCK_SAMPLE ? "광고성 봇을 반복해서 만들어 계정이 정지됐어요." : null;
  try {
    await apiFetch("/users/me", { stayWhenSuspended: true });
    return null;
  } catch (e) {
    if (e instanceof ApiError && e.code === SUSPENDED_CODE) return e.message;
    throw e;
  }
}

// 명세서 설정 값은 소문자 (예: default_llm "openai"). 화면은 고르는 글자 그대로
const EMBEDDING_API: Record<BotDefaults["embedding"], string> = { OBot: "obot", Voyage: "voyage", OpenAI: "openai" };
const LLM_API: Record<BotDefaults["llm"], string> = { Claude: "claude", GPT: "openai", OBot: "obot" };

function fromApi<K extends string>(table: Record<K, string>, value: string | undefined, fallback: K): K {
  return (Object.keys(table) as K[]).find((k) => table[k] === value) ?? fallback;
}

interface RawSettings {
  defaultEmbedding?: string;
  defaultLlm?: string;
  prBranch?: string;
  theme?: string;
}

function toDefaults(raw: RawSettings): BotDefaults {
  return {
    embedding: fromApi(EMBEDDING_API, raw.defaultEmbedding, "OBot"),
    llm: fromApi(LLM_API, raw.defaultLlm, "Claude"),
    branchName: raw.prBranch ?? "obot/setup",
  };
}

interface RawInstallation {
  account: string;
  repoCount: number;
}

// 설치 목록 API 가 없으면 레포 목록(/github/repos)을 소유자별로 묶어서 대신 보여 준다
async function installationsFromRepos(): Promise<RawInstallation[]> {
  const res = await apiFetchOrNull<{ repos: { fullName: string }[] }>("/github/repos");
  const counts = new Map<string, number>();
  for (const { fullName } of res?.repos ?? []) {
    const owner = fullName.split("/")[0];
    counts.set(owner, (counts.get(owner) ?? 0) + 1);
  }
  return [...counts].map(([account, repoCount]) => ({ account, repoCount }));
}

export async function getSettings(): Promise<UserSettings> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockSettings : mockNewUserSettings;
  // 설정 · 설치 목록 API 는 서버에 아직 없을 수 있다(명세서 #34 · #35): 404 면 기본값으로 화면을 그린다
  const [settings, installations, rags, { bots }] = await Promise.all([
    apiFetchOrNull<RawSettings>("/users/me/settings"),
    apiFetchOrNull<{ installations: RawInstallation[] }>("/github/installations").then(
      (list) => list?.installations ?? installationsFromRepos(),
    ),
    apiFetch<{ ragCount: number; documentCount: number }>("/rags"),
    apiFetch<{ bots: unknown[] }>("/bots"),
  ]);
  return {
    github: installations.map((i) => ({
      login: i.account,
      repoCount: i.repoCount,
      url: `https://github.com/${i.account}`,
    })),
    defaults: toDefaults(settings ?? {}),
    counts: { rags: rags.ragCount, documents: rags.documentCount, bots: bots.length },
  };
}

/** 명세서: PATCH /users/me/settings 에 바꿀 필드만 보낸다. 응답은 설정 조회와 같다 */
export async function updateBotDefaults(patch: Partial<BotDefaults>): Promise<BotDefaults> {
  if (USE_MOCK) return { ...mockSettings.defaults, ...patch };
  const body: RawSettings = {};
  if (patch.embedding) body.defaultEmbedding = EMBEDDING_API[patch.embedding];
  if (patch.llm) body.defaultLlm = LLM_API[patch.llm];
  if (patch.branchName !== undefined) body.prBranch = patch.branchName;
  return toDefaults(await apiFetch<RawSettings>("/users/me/settings", { method: "PATCH", json: body }));
}

export async function deleteAccount(): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch<void>("/users/me", { method: "DELETE", json: { confirm: "삭제" } });
}

/** GitHub App 설치 · 계정 추가 */
export { GITHUB_APP_INSTALL_URL } from "./repo";

export async function logout(): Promise<void> {
  if (USE_MOCK) {
    // 바로 로그인(/api/mock-login)의 세션 쿠키는 httpOnly 라 서버에서 지운다
    await fetch("/api/mock-login", { method: "DELETE" });
    return;
  }
  await apiFetch<void>("/auth/logout", { method: "POST" });
}
