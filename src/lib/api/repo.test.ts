import { describe, expect, it } from "vitest";
import { branchProblem, getRepos, isBranchAvailable } from "./repo";

describe("repo api (mock)", () => {
  it("getRepos 는 기본으로 연결한 레포가 없다", async () => {
    expect((await getRepos()).repos).toEqual([]);
  });

  it("isBranchAvailable 은 이미 있는 브랜치면 false", async () => {
    expect(await isBranchAvailable("acme/Flooding-AI-V2", "obot/sangpum-annae")).toBe(false);
    expect(await isBranchAvailable("acme/Flooding-AI-V2", "obot/sangpum-annae-2")).toBe(true);
  });

  it("branchProblem 은 obot/ 규칙 · 같은 브랜치 · 잘못된 이름을 막는다", () => {
    expect(branchProblem("main", "obot/shop")).toBeNull();
    expect(branchProblem("main", "main")).toMatch("obot/");
    expect(branchProblem("obot/x", "obot/x")).toMatch("달라야");
    expect(branchProblem("main", "obot/feature x..y")).toMatch("쓸 수 없어요");
    expect(branchProblem("main", "obot/a..b")).toMatch("쓸 수 없어요");
    expect(branchProblem("main", "obot/")).toMatch("쓸 수 없어요");
    expect(branchProblem(" ", "obot/x")).toMatch("넣어 주세요");
  });
});
