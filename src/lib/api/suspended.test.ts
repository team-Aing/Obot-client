// 정지된 계정: API 가 403 ACCOUNT_SUSPENDED 를 주면 /suspended 로 보내고, 그 화면에서는 다시 보내지 않는다
import { afterEach, describe, expect, it, vi } from "vitest";
import { isSuspendedRedirect } from "../session";
import { TEST_BASE, resetApi } from "./test-api";

afterEach(() => {
  vi.doUnmock("next/headers");
  resetApi();
});

const MESSAGE = "광고성 봇을 반복해서 만들어 정지됐어요";

async function load(where: "server" | "browser", body: object, status: number, pathname = "/bots") {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", TEST_BASE);
  vi.resetModules();
  vi.doMock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
  vi.stubGlobal("fetch", async () => Response.json(body, { status }));
  const assign = vi.fn();
  vi.stubGlobal("window", where === "server" ? undefined : { location: { pathname, assign } });
  return { assign, ...(await import("./client")), ...(await import("./user")) };
}
const suspended = { error: { code: "ACCOUNT_SUSPENDED", message: MESSAGE } };

describe("정지된 계정", () => {
  it("서버에서 그리던 화면이면 정지 안내로 보낸다", async () => {
    const { apiFetch } = await load("server", suspended, 403);
    const error = await apiFetch("/bots").catch((e: unknown) => e);
    expect((error as { digest?: string }).digest).toContain("NEXT_REDIRECT;replace;/suspended;");
  });

  it("브라우저에서 누른 동작이어도 정지 안내로 옮긴다", async () => {
    const { apiFetch, assign } = await load("browser", suspended, 403);
    await expect(apiFetch("/bots")).rejects.toMatchObject({ code: "ACCOUNT_SUSPENDED" });
    expect(assign).toHaveBeenCalledWith("/suspended");
  });

  it("이미 정지 안내 화면이면 다시 옮기지 않는다", async () => {
    const { apiFetch, assign } = await load("browser", suspended, 403, "/suspended");
    await expect(apiFetch("/bots")).rejects.toMatchObject({ code: "ACCOUNT_SUSPENDED" });
    expect(assign).not.toHaveBeenCalled();
  });

  it("권한이 없을 뿐인 403 은 옮기지 않는다", async () => {
    const { apiFetch, assign } = await load("browser", { error: { code: "FORBIDDEN", message: "안 돼요" } }, 403);
    await expect(apiFetch("/bots")).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(assign).not.toHaveBeenCalled();
  });

  it("안내 화면은 이동하지 않고 서버 문구를 그대로 받는다", async () => {
    const { getSuspensionMessage } = await load("server", suspended, 403);
    expect(await getSuspensionMessage()).toBe(MESSAGE);
  });

  it("정지가 풀렸으면 문구가 없다", async () => {
    const { getSuspensionMessage } = await load("server", { user_id: "u_1" }, 200);
    expect(await getSuspensionMessage()).toBeNull();
  });

  it("정지 안내로 가는 이동인지 로그인 만료 이동과 구분한다", async () => {
    const banned = await load("server", suspended, 403);
    expect(isSuspendedRedirect(await banned.apiFetch("/bots").catch((e: unknown) => e))).toBe(true);
    const expired = await load("server", { error: { code: "UNAUTHORIZED", message: "로그인" } }, 401);
    expect(isSuspendedRedirect(await expired.apiFetch("/bots").catch((e: unknown) => e))).toBe(false);
  });
});
