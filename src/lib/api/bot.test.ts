import { describe, expect, it } from "vitest";
import { getBots } from "./bot";

describe("bot api (mock)", () => {
  it("getBots 는 기본으로 빈 목록을 반환한다", async () => {
    expect(await getBots()).toEqual([]);
  });
});
