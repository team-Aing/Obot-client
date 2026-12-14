// 백엔드 규칙: POST · PUT · PATCH · DELETE 는 GET /users/me 가 준 csrf_token 을 X-OBot-CSRF 로 보내야 한다 (아니면 403)
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEST_BASE, resetApi } from "./test-api";

afterEach(resetApi);

const forbidden = (message: string) => Response.json({ error: { code: "FORBIDDEN", message } }, { status: 403 });

/** 백엔드처럼 토큰을 검사하는 가짜 서버. token 을 바꾸면 다시 로그인해 세션이 바뀐 것과 같다 */
async function startServer() {
  const server = {
    token: "token-1",
    loggedIn: true,
    canWrite: true,
    tokenRequests: 0,
    writes: [] as string[], // 검사를 통과한 요청
    rejected: 0,
  };
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", TEST_BASE);
  vi.resetModules();
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const path = url.replace(TEST_BASE, "");
    const header = new Headers(init.headers).get("X-OBot-CSRF");
    if (method === "GET") {
      if (path !== "/users/me") return Response.json({ header });
      server.tokenRequests += 1;
      if (!server.loggedIn)
        return Response.json({ error: { code: "UNAUTHORIZED", message: "로그인이 필요해요" } }, { status: 401 });
      return Response.json({ user_id: "u_1", csrf_token: server.token });
    }
    if (header !== server.token) {
      server.rejected += 1;
      return forbidden("CSRF 토큰이 맞지 않아요");
    }
    if (!server.canWrite) {
      server.rejected += 1;
      return forbidden("이 레포에 쓸 권한이 없어요");
    }
    server.writes.push(`${method} ${path}`);
    return new Response(null, { status: 204 });
  });
  const { apiFetch } = await import("./client");
  return { server, apiFetch };
}

describe("CSRF 토큰", () => {
  it.each(["POST", "PUT", "PATCH", "DELETE"])("%s 요청에 토큰을 붙인다", async (method) => {
    const { server, apiFetch } = await startServer();
    await apiFetch("/x", { method });
    expect(server.writes).toEqual([`${method} /x`]);
  });

  it("파일 업로드에도 붙인다", async () => {
    const { server, apiFetch } = await startServer();
    await apiFetch("/files", { method: "POST", form: new FormData() });
    expect(server.writes).toEqual(["POST /files"]);
  });

  it("조회에는 토큰을 받지도 붙이지도 않는다", async () => {
    const { server, apiFetch } = await startServer();
    expect(await apiFetch("/x")).toEqual({ header: null });
    expect(server.tokenRequests).toBe(0);
  });

  it("여러 요청을 한꺼번에 보내도 토큰은 한 번만 받는다", async () => {
    const { server, apiFetch } = await startServer();
    await Promise.all([apiFetch("/a", { method: "POST" }), apiFetch("/b", { method: "POST" })]);
    await apiFetch("/c", { method: "POST" });
    expect(server.writes).toHaveLength(3);
    expect(server.tokenRequests).toBe(1);
  });

  it("다시 로그인해 토큰이 바뀌었으면 새로 받아 한 번 더 보낸다", async () => {
    const { server, apiFetch } = await startServer();
    await apiFetch("/a", { method: "POST" });
    server.token = "token-2";
    await apiFetch("/b", { method: "POST" });
    expect(server.writes).toEqual(["POST /a", "POST /b"]);
  });

  it("토큰은 맞는데 권한이 없으면 다시 보내지 않고 에러를 그대로 알린다", async () => {
    const { server, apiFetch } = await startServer();
    server.canWrite = false;
    await expect(apiFetch("/a", { method: "PUT" })).rejects.toMatchObject({
      status: 403,
      message: "이 레포에 쓸 권한이 없어요",
    });
    expect(server.rejected).toBe(1);
  });

  it("토큰을 못 받으면 그 에러를 알리고, 다음 요청에서 다시 받는다", async () => {
    const { server, apiFetch } = await startServer();
    server.loggedIn = false;
    await expect(apiFetch("/a", { method: "POST" })).rejects.toMatchObject({ status: 401 });
    server.loggedIn = true;
    await apiFetch("/a", { method: "POST" });
    expect(server.writes).toEqual(["POST /a"]);
  });
});
