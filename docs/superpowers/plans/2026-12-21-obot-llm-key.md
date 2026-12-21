# OBot LLM 키 발급 버튼 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 봇 만들기 마지막 화면(`/bots/new/confirm`)의 `OBOT_LLM_KEY` 줄에서 OBot LLM 키를 받고 복사하게 한다.

**Architecture:** `src/lib/api/rag.ts`에 조회·발급 함수 두 개를 더하고, `EnvKeyList`의 `OBOT_LLM_KEY` 줄이 "발급" 버튼 또는 "가린 값 + 복사 버튼"을 그리게 한다. 상태(키·발급 중·실패)는 `page.tsx`가 가진다.

**Tech Stack:** Next.js 16, React 19, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-obot-llm-key-design.md`

## Global Constraints

- 백엔드: 발급 `POST /rags/{id}/llm-key`, 조회 `GET /rags/{id}/api-key?kind=llm` (없으면 404). 응답 `{ env_name, key, created_at }`.
- 키 접두사 `obk_llm_`, 환경 변수 이름 `OBOT_LLM_KEY`.
- 피그마에 없는 새 모양 금지: 버튼 글자는 "다시 받기"와 같은 `text-[11px] font-semibold text-app-accent`, 값 줄은 `OBOT_EMBED_KEY` 줄과 같은 모양.
- 문구: 버튼 "발급", 받은 뒤 설명 "OBot LLM 키 · 값까지 채워 뒀어요", 실패 "OBot LLM 키를 받지 못했어요.", 다시 시도 "다시 받기", 복사 토스트 "OBOT_LLM_KEY 값을 복사했어요".

## Review Focus

1. 발급 버튼을 빠르게 두 번 누름 → 요청은 한 번만 (발급 중 비활성).
2. 조회(GET)가 실패하거나 404 → 오류를 보이지 않고 "발급" 버튼만 보인다.
3. 임베딩 키 실패와 LLM 키 실패가 동시에 나도 "다시 받기" 버튼 둘이 서로 다른 키를 다시 받는다 (접근 이름으로 구분).
4. `ragId`가 없으면 "발급" 버튼이 없다.
5. 직접 임베딩(`custom`) 모드에서도 LLM 키는 받을 수 있다.

---

### Task 1: API 함수

**Files:**
- Modify: `src/lib/api/rag.ts` (`getRagEmbedKey` 아래)
- Test: `src/lib/api/spec.test.ts` ("키 재발급" 테스트 옆), `src/lib/api/rag.test.ts` (목업)

**Interfaces:**
- Produces: `getRagLlmKey(ragId: string): Promise<{ key: string; masked: string } | null>`, `issueRagLlmKey(ragId: string): Promise<{ key: string; masked: string }>`

- [ ] **Step 1: 실패하는 테스트**

`spec.test.ts`:
```ts
it("LLM 키 조회는 GET /rags/{id}/api-key?kind=llm, 없으면 null", async () => {
  const calls = stubApi(() => ({ env_name: "OBOT_LLM_KEY", key: "obk_llm_aaaabbbbccccdddd", created_at: "x" }));
  const { getRagLlmKey } = await import("./rag");
  expect(await getRagLlmKey("rag_1")).toEqual({ key: "obk_llm_aaaabbbbccccdddd", masked: "obk_llm_aaaab••••••••dddd" });
  expect(calls[0]).toMatchObject({ method: "GET", path: "/rags/rag_1/api-key?kind=llm" });
});
it("LLM 키가 없으면(404) getRagLlmKey 는 null", async () => {
  stubApi(() => notFound());
  const { getRagLlmKey } = await import("./rag");
  expect(await getRagLlmKey("rag_1")).toBeNull();
});
it("LLM 키 발급은 POST /rags/{id}/llm-key", async () => {
  const calls = stubApi(() => ({ env_name: "OBOT_LLM_KEY", key: "obk_llm_aaaabbbbccccdddd", created_at: "x" }));
  const { issueRagLlmKey } = await import("./rag");
  expect((await issueRagLlmKey("rag_1")).key).toBe("obk_llm_aaaabbbbccccdddd");
  expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/llm-key" });
});
```
`rag.test.ts` (목업): `getRagLlmKey("rag_1")`은 `null`, `issueRagLlmKey("rag_1")`의 `key`는 `/^obk_llm_[0-9a-f]{16}$/`.

- [ ] **Step 2:** `npx vitest run src/lib/api` → 함수 없음으로 FAIL
- [ ] **Step 3: 구현** — 기존 `maskKey` 재사용. 목업: 조회는 `null`(처음엔 버튼이 보이게), 발급은 `randomKey`를 접두사 인자(`"obk_live_"` 기본, `"obk_llm_"`)를 받게 바꿔 사용.
- [ ] **Step 4:** `npx vitest run src/lib/api` → PASS
- [ ] **Step 5: 커밋** `feat: OBot LLM 키 조회 · 발급 API 함수`

### Task 2: EnvKeyList의 OBOT_LLM_KEY 줄

**Files:**
- Modify: `src/app/(wizard)/bots/new/confirm/_components/env-key-list.tsx`
- Test: `.../_components/env-key-list.test.tsx`

**Interfaces:**
- Produces: `EnvKeyList` props에 `llmKey?: { masked?: string; issuing?: boolean; onIssue?: () => void; onCopy?: () => void }` 추가. `llmKey`가 없으면 지금과 같다 (기존 테스트 그대로 통과).

- [ ] **Step 1: 실패하는 테스트**
  - `llmKey={{ onIssue }}` → "발급" 버튼 클릭 시 `onIssue` 1회, 설명 "OBot LLM 쓸 때 · 무료"는 그대로.
  - `llmKey={{ onIssue, issuing: true }}` → "발급" 버튼 `disabled`.
  - `llmKey={{ masked: "obk_llm_aaaab••••dddd", onCopy }}` → 값 보임, "발급" 없음, 설명 "OBot LLM 키 · 값까지 채워 뒀어요", "OBOT_LLM_KEY 복사" 버튼 클릭 시 `onCopy` 1회.
- [ ] **Step 2:** `npx vitest run src/app/\(wizard\)/bots/new/confirm/_components/env-key-list.test.tsx` → FAIL
- [ ] **Step 3: 구현** — 값이 있으면 이름+설명 왼쪽 / 값+복사 버튼 오른쪽(`OBOT_EMBED_KEY` 줄 마크업 재사용, 작은 내부 함수로 뽑아 둘이 같이 씀). 없으면 기존 줄의 설명 옆에 "발급" 버튼. "키 이름은 백엔드와 확정 필요" 주석 삭제.
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5: 커밋** `feat: .env 목록에 OBot LLM 키 발급 버튼`

### Task 3: 확인 화면 연결

**Files:**
- Modify: `src/app/(wizard)/bots/new/confirm/page.tsx`
- Test: `src/app/(wizard)/bots/new/confirm/page.test.tsx`

**Interfaces:**
- Consumes: Task 1 함수, Task 2 `llmKey` prop.

- [ ] **Step 1: 실패하는 테스트** (`vi.mock("@/lib/api/rag")`에 `getRagLlmKey: vi.fn(async () => null)`, `issueRagLlmKey: vi.fn(async () => ({ key: "obk_llm_new", masked: "obk_llm_••••" }))` 추가)
  - "발급" 클릭 → `obk_llm_••••` 보임, `issueRagLlmKey`가 `"rag_1"`로 1회.
  - "전체 복사" 클릭 → 클립보드 글에 `OBOT_LLM_KEY=obk_llm_new` 포함 (`navigator.clipboard.writeText` 스텁).
  - `getRagLlmKey`가 기존 키를 주면 버튼 없이 값부터 보임.
  - `getRagLlmKey`가 거절돼도 `alert` 없음, "발급" 보임.
  - `issueRagLlmKey` 1회 거절 → `alert`에 "OBot LLM 키를 받지 못했어요", "OBOT_LLM_KEY 다시 받기" 클릭 → 값 보이고 `alert` 사라짐.
  - "발급" 빠르게 두 번 클릭 → `issueRagLlmKey` 1회.
  - `ragId` 없는 초안 → "발급" 없음.
- [ ] **Step 2:** `npx vitest run src/app/\(wizard\)/bots/new/confirm/page.test.tsx` → FAIL
- [ ] **Step 3: 구현** — `llmKey`·`llmIssuing`·`llmFailed` 상태. `ragId`가 있으면 들어올 때 `getRagLlmKey` (실패 무시). `LLM_LINES`의 `OBOT_LLM_KEY=` 뒤에 값. 실패 줄은 임베딩 실패 줄과 같은 모양, 두 "다시 받기" 버튼에 `aria-label` "OBOT_EMBED_KEY 다시 받기" / "OBOT_LLM_KEY 다시 받기" (기존 테스트의 이름도 맞춰 수정). 복사 토스트 "OBOT_LLM_KEY 값을 복사했어요".
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5:** `npm test && npm run typecheck && npm run lint && npm run build` 모두 통과
- [ ] **Step 6: 커밋** `feat: 봇 만들기 확인 화면에서 OBot LLM 키 받기`
