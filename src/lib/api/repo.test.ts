import { describe, expect, it } from "vitest";
import { branchProblem, getRepos, installUrlBackTo, isBranchAvailable } from "./repo";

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
    // OBot 브랜치는 백엔드 BRANCH_RE 와 같다: 대문자 · _ · . · 공백 · 빈 slug 는 안 된다
    for (const head of ["obot/Feature_1", "obot/a.b", "obot/feature x", "obot/", "obot/-a"]) {
      expect(branchProblem("main", head)).toMatch("영문 소문자");
    }
    // PR 받을 브랜치는 git 이 받는 이름이면 된다 (한글 · # · + · @)
    for (const base of ["배포", "feature/#12", "fix+hotfix", "user@x", "release/1.2"]) {
      expect(branchProblem(base, "obot/shop")).toBeNull();
    }
    for (const base of ["a..b", "a b", "-a", "a.lock", "a/", "a@{1}", "a~1"]) {
      expect(branchProblem(base, "obot/shop")).toMatch("쓸 수 없어요");
    }
    expect(branchProblem(" ", "obot/x")).toMatch("넣어 주세요");
  });

  it("installUrlBackTo 는 이미 쿼리가 있어도 state 를 하나만 붙인다", () => {
    expect(installUrlBackTo("https://github.com/apps/x/installations/new", "/bots/new/repo")).toBe(
      "https://github.com/apps/x/installations/new?state=%2Fbots%2Fnew%2Frepo",
    );
    expect(installUrlBackTo("https://github.com/apps/x/installations/new?target_id=1", "/settings")).toBe(
      "https://github.com/apps/x/installations/new?target_id=1&state=%2Fsettings",
    );
  });
});
