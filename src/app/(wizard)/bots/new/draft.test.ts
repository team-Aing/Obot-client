import { describe, expect, it } from "vitest";
import { CUSTOM_EMBED_KEYS, INITIAL_BOT_DRAFT, embeddingSummary, restoreBotDraft } from "./draft";

const base = INITIAL_BOT_DRAFT;

describe("embeddingSummary", () => {
  it("OBot 임베딩은 무료로 요약한다", () => {
    expect(embeddingSummary(base)).toBe("OBot 임베딩 · 무료");
  });

  it("내 임베딩 API는 API 종류를 묻지 않고 유료로 요약한다", () => {
    expect(embeddingSummary({ ...base, embedding: "user" })).toBe("내 임베딩 API · 유료");
  });

  // Obot-Server templates/obot_rag/fixed/embed_client.py 의 USER_VARS: 이름이 다르면 챗봇이 읽지 못한다
  it("내 임베딩 API는 챗봇 코드가 읽는 주소 · 키 · 모델 이름을 쓴다", () => {
    expect(CUSTOM_EMBED_KEYS.map((k) => k.name)).toEqual(["EMBED_BASE_URL", "EMBED_API_KEY", "EMBED_MODEL"]);
  });
});

// 새로고침하면 읽던 파일은 사라진다: 읽는 중이던 문서는 다시 고르라고 알려 준다
describe("restoreBotDraft", () => {
  it("읽는 중이던 문서는 오류로 바꾸고 다시 골라 달라고 한다", () => {
    const doc = {
      id: "d1",
      name: "상품",
      fileName: "a.csv",
      ext: "csv",
      recordCount: 0,
      fieldCount: 0,
      status: "reading" as const,
      progress: 0.4,
    };
    const ready = { ...doc, id: "d2", status: "ready" as const, progress: 1, recordCount: 3, serverId: "doc_2" };
    const restored = restoreBotDraft({ ...INITIAL_BOT_DRAFT, documents: [doc, ready] });
    expect(restored.documents[0]).toMatchObject({ status: "error", error: expect.stringMatching(/다시 골라/) });
    expect(restored.documents[1]).toEqual(ready);
  });

  it("서버에 올리지 못한 채 남은 문서도 다시 골라 달라고 한다 (파일은 새로고침하면 사라진다)", () => {
    const doc = {
      id: "d1",
      name: "상품",
      fileName: "a.csv",
      ext: "csv",
      recordCount: 3,
      fieldCount: 2,
      status: "ready" as const,
      progress: 1,
    };
    const restored = restoreBotDraft({ ...INITIAL_BOT_DRAFT, documents: [doc] });
    expect(restored.documents[0]).toMatchObject({ status: "error", error: expect.stringMatching(/다시 골라/) });
  });
});
