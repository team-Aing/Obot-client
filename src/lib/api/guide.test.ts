import { describe, expect, it } from "vitest";
import { GUIDE_EXAMPLES, GUIDE_UNKNOWN } from "../guide";
import { askGuide } from "./guide";

describe("askGuide", () => {
  it.each([
    ["OBot이 뭐예요?", "Pull Request"],
    ["어떻게 써요?", "새 봇 만들기"],
    ["무료로 쓸 수 있어?", "무료"],
    ["얼마예요?", "무료"],
    ["엑셀 파일도 돼?", "CSV"],
    ["파일 크기 제한 있어?", "50MB"],
    ["봇은 몇 개까지 만들 수 있어?", "최대 3개"],
    ["챗봇 몇 개 만들 수 있나요", "최대 3개"],
    ["파일은 몇 개까지 돼?", "50MB"],
    ["API 키를 맡겨야 하나요?", "전송되지 않아요"],
    ["내 레포는 안전해?", "직접 연결한"],
    ["올린 데이터는 어디로 가요?", "Claude"],
    ["Django도 지원해?", "FastAPI"],
    ["PR 머지하면 그다음엔?", ".env"],
    ["문서 내용이 바뀌면 어떻게 해?", "교체"],
    ["RAG를 몰라도 돼?", "몰라도"],
    ["GPT 쓸 수 있어?", "GPT"],
    ["깃허브 계정이 필요해?", "GitHub"],
  ])("%s → %s 를 알려 준다", async (question, expected) => {
    expect(await askGuide(question)).toContain(expected);
  });

  it("띄어쓰기와 대소문자가 달라도 같은 답을 한다", async () => {
    expect(await askGuide("fast api 만 지원 해?")).toBe(await askGuide("FastAPI만 지원해?"));
  });

  it("모르는 질문에는 지어내지 않고 모른다고 한다", async () => {
    expect(await askGuide("오늘 날씨 어때?")).toBe(GUIDE_UNKNOWN);
  });

  it("예시 질문에는 모두 답이 있다", async () => {
    for (const q of GUIDE_EXAMPLES) expect(await askGuide(q)).not.toBe(GUIDE_UNKNOWN);
  });
});
