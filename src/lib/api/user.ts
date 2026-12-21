// 로그인, 설정
import { mockNewUserSettings, mockSettings, mockUser } from "../mocks";
import { SESSION_COOKIE } from "../session";
import type { BotDefaults, User, UserSettings } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch, apiFetchOrNull, apiUrl } from "./client";

export type OAuthProvider = "github" | "datagsm";

/**
 * OAuth 시작 URL. 목업은 /signup 에서 가짜 세션을 만든다.
 * 실제 API 는 콜백(/auth/{provider}/callback)이 세션 쿠키를 붙여 첫 가입이면 /welcome, 아니면 / 로 보낸다 (/ 는 proxy 가 /bots 로)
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
  embedTokens?: UserSettings["embedTokens"]; // 명세서에 없음: 키는 RAG 마다 (/rags/{id}/api-key)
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
    embedTokens: settings?.embedTokens ?? [],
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

/** 레포별 OBot 임베딩 토큰 다시 발급. 이전 토큰은 바로 멈춘다. 명세서에 없음: 백엔드 확인 필요 (키는 RAG 마다) */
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
