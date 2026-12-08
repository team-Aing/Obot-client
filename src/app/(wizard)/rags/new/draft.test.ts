import { describe, expect, it } from "vitest";
import { CUSTOM_EMBED_KEY, embeddingSummary, type RagDraft } from "./draft";

const base: RagDraft = {
  embedding: "obot",
  name: "",
  documents: [],
  repo: "",
  baseBranch: "main",
  newBranch: "",
  newBranchEdited: false,
  autoRouter: true,
};

describe("embeddingSummary", () => {
  it("OBot 임베딩은 무료로 요약한다", () => {
    expect(embeddingSummary(base)).toBe("Obot 임베딩 · 무료");
  });

  it("내 임베딩 API는 API 종류를 묻지 않고 유료로 요약한다", () => {
    expect(embeddingSummary({ ...base, embedding: "custom" })).toBe("내 임베딩 API · 유료");
  });

  it("내 임베딩 API는 공통 키 이름 하나를 쓴다", () => {
    expect(CUSTOM_EMBED_KEY).toBe("EMBEDDING_API_KEY");
  });
});
