// 공통 fetch: baseURL, 인증, 에러 처리
// 웹 API 는 https://{OBOT_HOST}/api/v1 아래에 있다 (API 명세서): NEXT_PUBLIC_API_BASE_URL 에 /api/v1 까지 넣는다

import { redirect } from "next/navigation";
import { EXPIRED_LOGIN_URL, SESSION_COOKIE, SUSPENDED_CODE, SUSPENDED_URL } from "../session";

const PUBLIC_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
// 배포에서는 NEXT_PUBLIC_API_BASE_URL 이 같은 주소의 "/api/v1" 이다. 서버 렌더링(Node)은 상대 주소로 fetch 할 수 없어서
// 같은 서버의 API 로 바로 간다 (API_INTERNAL_URL, 접두사 없이 예: http://127.0.0.1:8000)
const BASE_URL = (typeof window === "undefined" && process.env.API_INTERNAL_URL) || PUBLIC_BASE_URL;

/** 브라우저가 직접 여는 API 주소 (로그인 · 계정 연결처럼 페이지를 옮기는 링크) */
export const apiUrl = (path: string) => `${PUBLIC_BASE_URL}${path}`;

/** API를 아직 붙이지 않았으면 true → 각 함수가 mocks.ts 데이터를 반환 */
export const USE_MOCK = !PUBLIC_BASE_URL;

/**
 * 목업은 기본으로 "방금 가입한 사용자"(RAG · 봇 · 연결한 레포 없음)를 보여 준다.
 * 채워진 화면(목록 · 상세 · PR 실패)을 확인할 때만 예시 데이터를 켠다:
 * NEXT_PUBLIC_MOCK_SCENARIO=sample npm run dev
 */
export const MOCK_SAMPLE = USE_MOCK && process.env.NEXT_PUBLIC_MOCK_SCENARIO === "sample";

/** 명세서 에러 응답 {"error": {"code", "message"}} 를 담는다. code 예: BRANCH_EXISTS · INVALID_FILE · FILE_TOO_LARGE */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public publicRepo = false, // 공개 레포라 confirm_public 확인이 필요하다
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** 백엔드가 이유를 알려 준 에러(code 있음)면 그 문구, 아니면(연결 끊김 등) fallback */
export function apiErrorMessage(e: unknown, fallback: string) {
  return e instanceof ApiError && e.code ? e.message : fallback;
}

/** 공개 레포라 사용자의 확인을 받고 다시 보내야 하는 에러 */
export const needsPublicConfirm = (e: unknown) => e instanceof ApiError && e.publicRepo;

async function toApiError(res: Response) {
  const text = await res.text().catch(() => "");
  try {
    const body = JSON.parse(text) as { error?: { code?: unknown; message?: unknown; public_repo?: unknown } };
    const code = typeof body.error?.code === "string" ? body.error.code : undefined;
    const message = typeof body.error?.message === "string" ? body.error.message : undefined;
    if (code || message) return new ApiError(res.status, message ?? res.statusText, code, body.error?.public_repo === true);
  } catch {
    // JSON 이 아니면 본문 글자 그대로
  }
  return new ApiError(res.status, text || res.statusText);
}

// 명세서 필드는 snake_case (rag_id, embedding_mode), 화면 코드는 camelCase. 경계에서 한 번만 바꾼다
function convertKeys(value: unknown, key: (k: string) => string): unknown {
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, key));
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [key(k), convertKeys(v, key)]));
  }
  return value;
}

export const toCamel = (value: unknown) => convertKeys(value, (k) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase()));
export const toSnake = (value: unknown) => convertKeys(value, (k) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`));

export interface ApiInit {
  method?: string;
  json?: unknown; // snake_case 로 바꿔 JSON 으로 보낸다
  stayWhenSuspended?: boolean; // 정지된 계정이어도 안내 화면으로 보내지 않고 에러로만 알린다 (안내 화면 자신이 부를 때)
  public?: boolean; // 로그인 없이 부르는 API: CSRF 토큰(로그인 필요)을 받지 않는다
  form?: FormData; // multipart (파일 업로드). Content-Type 은 브라우저가 boundary 와 함께 붙인다
}

// Server Component 의 fetch 에는 브라우저 쿠키가 붙지 않는다: 받은 요청의 세션 쿠키를 꺼내 백엔드로 넘긴다
async function serverSessionCookie(): Promise<string | undefined> {
  if (typeof window !== "undefined") return undefined;
  const { cookies } = await import("next/headers"); // 클라이언트 컴포넌트도 이 파일을 쓰므로 서버에서만 불러온다
  const session = (await cookies()).get(SESSION_COOKIE);
  return session && `${SESSION_COOKIE}=${session.value}`;
}

async function send(path: string, { method, json, form }: ApiInit, csrfToken?: string) {
  const headers: Record<string, string> = {};
  const cookie = await serverSessionCookie();
  if (cookie) headers.Cookie = cookie;
  if (json !== undefined && !form) headers["Content-Type"] = "application/json";
  if (csrfToken) headers["X-OBot-CSRF"] = csrfToken;
  return fetch(`${BASE_URL}${path}`, {
    method,
    credentials: "include",
    headers,
    body: form ?? (json !== undefined ? JSON.stringify(toSnake(json)) : undefined),
  });
}

async function parse<T>(res: Response, stayWhenSuspended = false): Promise<T> {
  // 로그인 만료: 서버에서 그리던 화면은 로그인으로 보낸다. 브라우저에서는 입력값을 잃지 않게 에러로만 알린다
  if (res.status === 401 && typeof window === "undefined") redirect(EXPIRED_LOGIN_URL);
  if (!res.ok) {
    const error = await toApiError(res);
    if (error.code === SUSPENDED_CODE && !stayWhenSuspended) {
      if (typeof window === "undefined") redirect(SUSPENDED_URL);
      if (window.location.pathname !== SUSPENDED_URL) window.location.assign(SUSPENDED_URL);
    }
    throw error;
  }
  if (res.status === 204) return undefined as T;
  return toCamel(await res.json()) as T;
}

// CSRF: 바꾸는 요청(POST · PUT · PATCH · DELETE)은 GET /users/me 의 csrf_token 을 X-OBot-CSRF 로 함께 보내야 한다 (없으면 403)
const isWrite = (method = "GET") => !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());

let csrfToken: Promise<string> | null = null;

function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  const request = send("/users/me", {})
    .then((res) => parse<{ csrfToken: string }>(res))
    .then((me) => me.csrfToken);
  // 서버에서는 여러 사용자가 이 모듈을 함께 쓰므로 브라우저에서만 기억한다
  if (typeof window !== "undefined") {
    csrfToken = request;
    request.catch(() => {
      if (csrfToken === request) csrfToken = null; // 다음 요청에서 다시 받는다
    });
  }
  return request;
}

export async function apiFetch<T>(path: string, init: ApiInit = {}): Promise<T> {
  if (init.public || !isWrite(init.method)) return parse<T>(await send(path, init), init.stayWhenSuspended);

  const token = await getCsrfToken();
  const res = await send(path, init, token);
  if (res.status !== 403) return parse<T>(res);

  // 다른 탭에서 다시 로그인하면 토큰이 바뀐다: 새 토큰이 다를 때만 한 번 더 보낸다. 같으면 권한 문제라 그대로 알린다
  csrfToken = null;
  const fresh = await getCsrfToken();
  return parse<T>(fresh === token ? res : await send(path, init, fresh));
}

/** 없는 항목(404)이면 null */
export async function apiFetchOrNull<T>(path: string): Promise<T | null> {
  try {
    return await apiFetch<T>(path);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
