import { describe, expect, it } from "vitest";
import { getRepos, isBranchAvailable } from "./repo";

describe("repo api (mock)", () => {
  it("getRepos 는 기본으로 연결한 레포가 없다", async () => {
    expect(await getRepos()).toEqual([]);
  });

  it("isBranchAvailable 은 이미 있는 브랜치면 false", async () => {
    expect(await isBranchAvailable("acme/Flooding-AI-V2", "obot/sangpum-annae")).toBe(false);
    expect(await isBranchAvailable("acme/Flooding-AI-V2", "obot/sangpum-annae-2")).toBe(true);
  });
});
