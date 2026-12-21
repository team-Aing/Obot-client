import { describe, expect, it, vi } from "vitest";
import {
  BranchExistsError,
  addRagDocument,
  createRagPr,
  getRagEmbedKey,
  getRagLlmKey,
  issueRagLlmKey,
  startRag,
  getRag,
  getRags,
  reissueEmbedKey,
  renameRagDocument,
  sendRagChanges,
} from "./rag";

// NEXT_PUBLIC_API_BASE_URL 미설정 → 목업. 기본은 방금 가입한 사용자(데이터 없음)
describe("rag api (mock)", () => {
  it("getRags 는 기본으로 빈 목록을 반환한다", async () => {
    expect(await getRags()).toEqual([]);
  });

  it("getRag 는 기본으로 예시 RAG 도 찾지 않는다", async () => {
    expect(await getRag("rag_1")).toBeNull();
  });

  const target = { repo: "acme/shop-api", baseBranch: "main", headBranch: "obot/sangpum-annae", autoRouter: true };

  it("startRag 는 새 RAG id 를, getRagEmbedKey 는 키를 돌려준다", async () => {
    const { ragId } = await startRag("obot");
    expect(ragId).toMatch(/^rag_/);
    expect((await getRagEmbedKey(ragId))?.key).toMatch(/^obk_live_/);
  });

  it("createRagPr 는 진행 단계를 알리고 PR 요약을 돌려준다", async () => {
    vi.useFakeTimers();
    const progress: number[] = [];
    const result = createRagPr("rag_1", target, (done) => progress.push(done));
    await vi.runAllTimersAsync();
    const pr = await result;
    vi.useRealTimers();
    expect(progress).toEqual([1, 2, 3, 4]);
    expect(pr).toMatchObject({ head: "obot/sangpum-annae", base: "main", mergeable: true });
    expect(pr.files.map((f) => f.path)).toContain("app/main.py");
  });

  it("createRagPr 는 브랜치가 이미 있으면 BranchExistsError", async () => {
    await expect(createRagPr("rag_1", { ...target, repo: "acme/Flooding-AI-V2", autoRouter: false })).rejects.toBeInstanceOf(
      BranchExistsError,
    );
  });

  it("addRagDocument 는 파일 이름으로 slug 를 만든다", async () => {
    const doc = await addRagDocument("rag_1", {
      name: "반품 정책",
      fileName: "returns.csv",
      recordCount: 18,
      file: new File(["a,b"], "returns.csv"),
    });
    expect(doc).toMatchObject({ name: "반품 정책", slug: "returns", recordCount: 18 });
  });

  it("renameRagDocument 는 바꾼 이름을 돌려준다", async () => {
    expect(await renameRagDocument("rag_1", "doc_1", "전체 상품")).toEqual({ name: "전체 상품" });
  });

  it("sendRagChanges 는 PR 번호를 돌려준다", async () => {
    expect(await sendRagChanges("rag_1")).toEqual({ prNumber: 1 });
  });

  it("reissueEmbedKey 는 전체 키와 가린 키를 돌려준다", async () => {
    const { key, masked } = await reissueEmbedKey("rag_1");
    expect(key).toMatch(/^obk_live_[0-9a-f]{16}$/);
    expect(masked).toBe(`${key.slice(0, 13)}••••••••${key.slice(-4)}`);
  });

  it("OBot LLM 키는 처음엔 없고(null), 발급하면 obk_llm_ 키를 돌려준다", async () => {
    expect(await getRagLlmKey("rag_1")).toBeNull();
    expect((await issueRagLlmKey("rag_1")).key).toMatch(/^obk_llm_[0-9a-f]{16}$/);
  });
});
