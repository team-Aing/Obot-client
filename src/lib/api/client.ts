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

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init.headers },
  });

  if (!res.ok) {
    throw await toApiError(res);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
