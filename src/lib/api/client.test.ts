import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch } from "./client";

// 명세서 에러 형식: {"error": {"code": "INVALID_FILE", "message": "..."}}
describe("apiFetch 에러", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("명세서 형식이면 상태 코드 · code · message 를 ApiError 에 담는다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ error: { code: "BRANCH_EXISTS", message: "이미 있는 브랜치예요" } }), {
          status: 409,
        }),
      ),
    );
    const error = await apiFetch("/bots").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: "BRANCH_EXISTS", message: "이미 있는 브랜치예요" });
  });

  it("JSON 이 아니면 code 없이 본문 글자를 message 로 쓴다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Bad Gateway", { status: 502 })));
    const error = await apiFetch("/bots").catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 502, code: undefined, message: "Bad Gateway" });
  });
});
