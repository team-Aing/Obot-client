// 공통 fetch: baseURL, 인증, 에러 처리

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

/** API를 아직 붙이지 않았으면 true → 각 함수가 mocks.ts 데이터를 반환 */
export const USE_MOCK = !BASE_URL;

/**
 * 목업은 기본으로 "방금 가입한 사용자"(RAG · 봇 · 연결한 레포 없음)를 보여 준다.
 * 채워진 화면(목록 · 상세 · PR 실패)을 확인할 때만 예시 데이터를 켠다:
 * NEXT_PUBLIC_MOCK_SCENARIO=sample npm run dev
 */
export const MOCK_SAMPLE = USE_MOCK && process.env.NEXT_PUBLIC_MOCK_SCENARIO === "sample";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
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
    throw new ApiError(res.status, await res.text().catch(() => res.statusText));
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
