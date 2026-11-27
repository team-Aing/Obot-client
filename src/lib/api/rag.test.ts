import { describe, expect, it } from "vitest";
import { mockRags } from "../mocks";
import { createRag, getRag, getRags } from "./rag";

// NEXT_PUBLIC_API_BASE_URL 미설정 → mocks.ts 데이터 사용
describe("rag api (mock)", () => {
  it("getRags 는 목 데이터를 반환한다", async () => {
    expect(await getRags()).toEqual(mockRags);
  });

  it("getRag 는 없는 id 에 null 을 반환한다", async () => {
    expect(await getRag("nope")).toBeNull();
  });

  it("createRag 는 문서 수를 반영한 open 상태 RAG 를 만든다", async () => {
    const rag = await createRag({
      name: "테스트",
      documents: ["a.md", "b.md"],
      embeddingModel: "text-embedding-3-small",
      repo: "obot/test",
    });
    expect(rag).toMatchObject({ name: "테스트", documentCount: 2, status: "open" });
  });
});
