// 테스트 전용: 실제 API 모드(NEXT_PUBLIC_API_BASE_URL 있음)로 바꾸고 fetch 를 가로챈다.
// stubApi 다음에 대상 모듈을 dynamic import 해야 USE_MOCK 이 false 로 다시 계산된다.
import { vi } from "vitest";

export const TEST_BASE = "http://api.test/api/v1";

export interface ApiCall {
  method: string;
  path: string;
  body: unknown; // JSON 이면 파싱한 값, multipart 면 FormData
  contentType: string | undefined;
}

/**
 * GET /users/me 는 내 정보 + CSRF 토큰이라 handler 대신 me 로 답하고 calls 에도 넣지 않는다
 * (바꾸는 요청마다 먼저 불릴 수 있다. 토큰 동작은 csrf.test.ts 에서 확인)
 */
export function stubApi(handler: (call: ApiCall) => unknown, me: object = {}) {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", TEST_BASE);
  vi.resetModules();
  const calls: ApiCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      const call: ApiCall = {
        method: init.method ?? "GET",
        path: url.replace(TEST_BASE, ""),
        body: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
        contentType: headers.get("Content-Type") ?? undefined,
      };
      if (call.method === "GET" && call.path === "/users/me") return Response.json({ csrf_token: "csrf-test", ...me });
      calls.push(call);
      const result = await handler(call);
      if (result instanceof Response) return result;
      return result === undefined ? new Response(null, { status: 204 }) : Response.json(result);
    }),
  );
  return calls;
}

export function resetApi() {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
}

export function notFound() {
  return Response.json({ error: { code: "NOT_FOUND", message: "없어요" } }, { status: 404 });
}
