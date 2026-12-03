import { describe, expect, it } from "vitest";
import { getRepos, isBranchAvailable } from "./repo";

describe("repo api (mock)", () => {
  it("getRepos 는 최근 푸시 순으로 레포를 돌려준다", async () => {
    const repos = await getRepos();
    expect(repos.map((r) => r.fullName)).toEqual([
      "acme/shop-api",
      "acme/Flooding-AI-V2",
      "obot-user/side-project",
    ]);
  });

  it("isBranchAvailable 은 이미 있는 브랜치면 false", async () => {
    expect(await isBranchAvailable("acme/Flooding-AI-V2", "obot/sangpum-annae")).toBe(false);
    expect(await isBranchAvailable("acme/Flooding-AI-V2", "obot/sangpum-annae-2")).toBe(true);
  });
});
