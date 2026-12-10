import { describe, expect, it } from "vitest";
import {
  BranchExistsError,
  addRagDocument,
  createRag,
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

  it("createRag 는 PR 이 열린 RAG 와 PR 요약을 돌려준다", async () => {
    const { rag, pr } = await createRag({
      name: "상품 안내",
      embedding: "obot",
      documents: [{ name: "상품 목록", fileName: "products.csv", recordCount: 128 }],
      repo: "acme/shop-api",
      baseBranch: "main",
      newBranch: "obot/sangpum-annae",
      autoRouter: true,
    });
    expect(rag).toMatchObject({ name: "상품 안내", status: "pr_open", repo: "acme/shop-api", branch: "main" });
    expect(rag.documents[0]).toMatchObject({ slug: "products", recordCount: 128 });
    expect(pr).toMatchObject({ number: rag.prNumber, head: "obot/sangpum-annae", base: "main" });
    expect(pr.files.map((f) => f.path)).toContain("app/main.py");
  });

  it("createRag 는 브랜치가 이미 있으면 BranchExistsError", async () => {
    await expect(
      createRag({
        name: "상품 안내",
        embedding: "obot",
        documents: [],
        repo: "acme/Flooding-AI-V2",
        baseBranch: "main",
        newBranch: "obot/sangpum-annae",
        autoRouter: false,
      }),
    ).rejects.toBeInstanceOf(BranchExistsError);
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
});
