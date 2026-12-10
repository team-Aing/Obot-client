// 공통 fetch: baseURL, 인증, 에러 처리
// 웹 API 는 https://{OBOT_HOST}/api/v1 아래에 있다 (API 명세서): NEXT_PUBLIC_API_BASE_URL 에 /api/v1 까지 넣는다

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

/** API를 아직 붙이지 않았으면 true → 각 함수가 mocks.ts 데이터를 반환 */
export const USE_MOCK = !BASE_URL;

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
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function toApiError(res: Response) {
  const text = await res.text().catch(() => "");
  try {
    const body = JSON.parse(text) as { error?: { code?: unknown; message?: unknown } };
    const code = typeof body.error?.code === "string" ? body.error.code : undefined;
    const message = typeof body.error?.message === "string" ? body.error.message : undefined;
    if (code || message) return new ApiError(res.status, message ?? res.statusText, code);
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
  form?: FormData; // multipart (파일 업로드). Content-Type 은 브라우저가 boundary 와 함께 붙인다
}

export async function apiFetch<T>(path: string, { method, json, form }: ApiInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: "include",
    ...(form
      ? { body: form }
      : json !== undefined
        ? { body: JSON.stringify(toSnake(json)), headers: { "Content-Type": "application/json" } }
        : {}),
  });

  if (!res.ok) {
    throw await toApiError(res);
  }
  if (res.status === 204) return undefined as T;
  return toCamel(await res.json()) as T;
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
