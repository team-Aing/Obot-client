// Server Component 의 fetch 에는 브라우저 쿠키가 붙지 않는다: 받은 요청의 세션 쿠키를 백엔드로 넘겨야 한다
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEST_BASE, resetApi } from "./test-api";

afterEach(() => {
  vi.doUnmock("next/headers");
  resetApi();
});

/** 요청에 cookies 를 담아 부르고, 백엔드가 받은 Cookie 헤더를 돌려준다 */
async function cookieSeenByBackend(where: "server" | "browser", cookies: Record<string, string>) {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", TEST_BASE);
  vi.resetModules();
  vi.doMock("next/headers", () => ({
    cookies: async () => ({ get: (name: string) => (name in cookies ? { name, value: cookies[name] } : undefined) }),
  }));
  let seen: string | null = null;
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit = {}) => {
    seen = new Headers(init.headers).get("Cookie");
    return Response.json({});
  });
  if (where === "server") vi.stubGlobal("window", undefined);
  const { apiFetch } = await import("./client");
  await apiFetch("/bots");
  return seen;
}

describe("서버에서 부를 때 세션 쿠키", () => {
  it("로그인한 사용자의 세션 쿠키만 백엔드로 넘긴다", async () => {
    expect(await cookieSeenByBackend("server", { obot_session: "abc", theme: "dark" })).toBe("obot_session=abc");
  });

  it("로그인하지 않았으면 쿠키를 보내지 않는다", async () => {
    expect(await cookieSeenByBackend("server", { theme: "dark" })).toBeNull();
  });

  it("브라우저에서는 직접 붙이지 않는다 (브라우저가 알아서 보낸다)", async () => {
    expect(await cookieSeenByBackend("browser", { obot_session: "abc" })).toBeNull();
  });
});

describe("로그인이 만료됐을 때 (401)", () => {
  async function callWithExpiredSession(where: "server" | "browser") {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", TEST_BASE);
    vi.resetModules();
    vi.doMock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
    vi.stubGlobal("fetch", async () =>
      Response.json({ error: { code: "UNAUTHORIZED", message: "로그인이 필요해요" } }, { status: 401 }),
    );
    if (where === "server") vi.stubGlobal("window", undefined);
    const { apiFetch } = await import("./client");
    return apiFetch("/bots").catch((e: unknown) => e);
  }

  it("서버에서 그리던 화면이면 로그인 화면으로 보낸다", async () => {
    const error = await callWithExpiredSession("server");
    expect((error as { digest?: string }).digest).toContain("NEXT_REDIRECT;replace;/login?expired=1;");
  });

  it("브라우저에서 누른 동작이면 입력값을 잃지 않게 화면을 옮기지 않고 에러로 알린다", async () => {
    expect(await callWithExpiredSession("browser")).toMatchObject({ status: 401, message: "로그인이 필요해요" });
  });
});
