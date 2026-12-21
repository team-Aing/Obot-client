# 어드민 Claude 사용량 · 예상 비용 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/admin` "서비스 현황" 아래에 Claude 사용량 · 예상 비용 영역을 붙인다.

**Architecture:** `getClaudeUsage(period)`가 `/admin/claude-usage`를 부르고(없으면 목업), `admin/page.tsx`가 현황과 함께 서버에서 받아 넘긴다. 기간 선택 하나가 `getAdminStats`·`getClaudeUsage`를 같이 다시 부른다. 화면은 `_components/claude-usage.tsx`, 차트는 div 막대.

**Tech Stack:** Next.js 16 · React 19 · TypeScript · Tailwind 4 · Vitest + Testing Library

**Spec:** `docs/superpowers/specs/2026-12-21-admin-claude-usage-design.md`

작업 폴더: `/Users/xaeoon/Obot-client-admin` (admin 브랜치). 명령은 모두 이 폴더에서.

## Global Constraints

- 백엔드 호출은 `src/lib/api/*`에서만. `USE_MOCK`이면 목업 반환. 응답 타입은 `src/lib/types.ts`.
- 색은 `globals.css`의 `:root` / `.dark` 변수로만. 새 변수는 `--app-warn`(+ `@theme`의 `--color-app-warn`) 하나.
- 화면 문구 (그대로):
  - 용도: `fill` → `PR 생성(설정 채우기)`, `prompt_draft` → `봇 프롬프트 초안`, 그 외 원래 값
  - 안내(항상 보임): `예상 비용은 토큰 수 × 공시 단가로 계산한 값이에요. 실제 청구 금액과 남은 크레딧은 Anthropic Console(console.anthropic.com)에서 확인하세요.`
  - 단가 경고: `단가를 모르는 모델이 있어요: ` + 모델 이름을 `, `로 이어서
  - 예산 없음: `이번 달 예상 비용 $0.92` 형식
- 달러: `$` + `toFixed(2)`. 횟수: `toLocaleString()` + `회`. 토큰 카드: 기존 `nf`(ko-KR compact) → `입력 31만 / 출력 5.2만`.
- 날짜는 UTC 기준 `YYYY-MM-DD`.
- 끝나기 전 `npm test` → `npm run typecheck` → `npm run lint` → `npm run build` 모두 통과.

## Review Focus

1. 한국 시간 새벽(UTC로는 전날)에 열어도 "오늘"은 UTC 날짜여야 한다 → Task 2 `fillDays`에 `today` 인자, 페이지에서 `new Date().toISOString().slice(0,10)`.
2. `budgetUsd`가 0이면 0으로 나누지 않고 예산 없음처럼 금액만 보여야 한다 → Task 2 테스트.
3. 기간을 바꿀 때 사용량 API만 실패해도 현황은 새 기간으로 바뀌고, 사용량 영역에 `사용량을 불러오지 못했어요` 한 줄이 떠야 한다 → Task 3 테스트.
4. "전체"인데 `daily`가 비면 차트 대신 `이 기간에 사용한 기록이 없어요` → Task 2 테스트.
5. 기간을 빠르게 바꿔 이전 응답이 늦게 와도 마지막으로 고른 기간 값이 남아야 한다 → Task 3에서 요청 번호(ref)로 늦은 응답 무시.

---

### Task 1: 타입 · API · 목업

**Files:**
- Modify: `src/lib/types.ts` (`AdminStats` 아래)
- Modify: `src/lib/mocks.ts` (`mockAdminStats` 아래)
- Modify: `src/lib/api/admin.ts`
- Test: `src/lib/api/admin.test.ts`, `src/lib/api/spec.test.ts` ("관리자" describe)

**Interfaces:**
- Produces:
  ```ts
  export interface ClaudeUsageRow { requests: number; inputTokens: number; outputTokens: number; estimatedCostUsd: number }
  export interface ClaudeUsage extends ClaudeUsageRow {
    period: AdminPeriod;
    byPurpose: (ClaudeUsageRow & { purpose: string })[];
    daily: (ClaudeUsageRow & { day: string })[];
    month: { estimatedCostUsd: number; budgetUsd: number | null };
    unpricedModels: string[];
  }
  export const mockClaudeUsage: ClaudeUsage   // 요청서 응답 예시 그대로 (camelCase)
  export async function getClaudeUsage(period: AdminPeriod = "30d"): Promise<ClaudeUsage>
  ```

- [ ] **Step 1: 실패하는 테스트 작성**

`admin.test.ts`:
```ts
it("Claude 사용량 목업은 요청서 예시를 그대로 돌려준다", async () => {
  expect(await getClaudeUsage("30d")).toEqual(mockClaudeUsage);
  expect(mockClaudeUsage.estimatedCostUsd).toBe(1.14);
  expect(mockClaudeUsage.month).toEqual({ estimatedCostUsd: 0.92, budgetUsd: 20 });
});
```
`spec.test.ts` "관리자" 안:
```ts
it("Claude 사용량은 /admin/claude-usage?period= 에서 받아 camelCase 로 바꾼다", async () => {
  const calls = stubApi(() => ({
    period: "7d", requests: 1, input_tokens: 10, output_tokens: 2, estimated_cost_usd: 0.01,
    by_purpose: [{ purpose: "fill", requests: 1, input_tokens: 10, output_tokens: 2, estimated_cost_usd: 0.01 }],
    daily: [{ day: "2026-12-20", requests: 1, input_tokens: 10, output_tokens: 2, estimated_cost_usd: 0.01 }],
    month: { estimated_cost_usd: 0.5, budget_usd: null }, unpriced_models: ["x"],
  }));
  const { getClaudeUsage } = await import("./admin");
  const u = await getClaudeUsage("7d");
  expect(calls[0].path).toBe("/admin/claude-usage?period=7d");
  expect(u.byPurpose[0].inputTokens).toBe(10);
  expect(u.month).toEqual({ estimatedCostUsd: 0.5, budgetUsd: null });
  expect(u.unpricedModels).toEqual(["x"]);
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run src/lib/api/admin.test.ts src/lib/api/spec.test.ts` → FAIL (`getClaudeUsage` 없음)

- [ ] **Step 3: 구현** — 타입 · 목업 추가. `getClaudeUsage`: `USE_MOCK`이면 `mockClaudeUsage`, 아니면 `apiFetch<ClaudeUsage>(`/admin/claude-usage?period=${period}`)` (키 변환은 client가 함). 파일 위 명세 주석에 경로 추가.

- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS

- [ ] **Step 5: 커밋** — `git commit -m "feat: 어드민 Claude 사용량 API와 목업"`

---

### Task 2: 사용량 화면 컴포넌트

**Files:**
- Create: `src/app/admin/_components/claude-usage.tsx`
- Create: `src/app/admin/_components/claude-usage.test.tsx`
- Modify: `src/app/globals.css` (`--app-warn`: `:root` 주황 계열, `.dark` 밝은 주황. `@theme`에 `--color-app-warn: var(--app-warn);`)

**Interfaces:**
- Consumes: Task 1의 `ClaudeUsage`, `mockClaudeUsage`
- Produces:
  ```ts
  export function fillDays(daily: ClaudeUsage["daily"], period: AdminPeriod, today: string): { day: string; estimatedCostUsd: number }[]
  export function budgetLevel(cost: number, budget: number | null): { ratio: number; level: "ok" | "warn" | "danger" } | null
  export function purposeLabel(purpose: string): string
  export function ClaudeUsageSection(props: { usage: ClaudeUsage | null; today: string }): JSX.Element  // null = 불러오기 실패
  ```

규칙:
- `fillDays`: 7d/30d는 `today`에서 거꾸로 7·30일(오래된 날부터, `today` 포함). all은 `daily[0].day` ~ `today`, `daily`가 비면 `[]`. 없는 날은 0. UTC 날짜 계산은 `Date.UTC`/`toISOString()`으로.
- `budgetLevel`: `budget`이 null 또는 0 이하 → `null`. `ratio = cost / budget`. `ratio > 1` danger, `> 0.8` warn, 그 외 ok.
- 화면 순서: 제목 `Claude 사용량` → 카드 3개(`예상 비용` `$1.14` / `호출 수` `42회` / `토큰` `입력 31만 / 출력 5.2만`) → 이번 달 예산(바는 폭 `min(ratio,1)`, `$0.92 / $20.00` 라벨, 바 색 ok=`bg-app-accent`, warn=`bg-app-warn`, danger=`bg-app-danger`; `role="progressbar"` + `aria-valuenow`=퍼센트 정수) 또는 `이번 달 예상 비용 $0.92` → 일별 막대(가로 스크롤 `overflow-x-auto`, 막대마다 `title`=`날짜 $비용`, 높이는 최대값 대비 비율) → 용도별 표(용도 · 호출 수 · 입력 · 출력 · 예상 비용) → 단가 경고(있을 때만) → 안내 문구(항상).
- 스타일: 기존 카드와 같게 `rounded-[19.16px] bg-bot-card`, 라벨 `text-app-soft-text`, 값 `font-bold text-app-text`, 소제목은 `RecentList`의 `h2`와 같은 클래스.

- [ ] **Step 1: 실패하는 테스트 작성** (`claude-usage.test.tsx`)

```ts
describe("fillDays", () => {
  it("7d는 오늘(UTC)까지 7일을 채우고 빈 날은 0", () => {
    const days = fillDays(mockClaudeUsage.daily, "7d", "2026-12-21");
    expect(days.map((d) => d.day)).toEqual(["2026-12-15","2026-12-16","2026-12-17","2026-12-18","2026-12-19","2026-12-20","2026-12-21"]);
    expect(days[5].estimatedCostUsd).toBe(0.14);
    expect(days[6].estimatedCostUsd).toBe(0);
  });
  it("30d는 30칸", () => expect(fillDays([], "30d", "2026-12-21")).toHaveLength(30));
  it("all은 첫 기록부터 오늘까지, 기록이 없으면 빈 배열", () => {
    expect(fillDays(mockClaudeUsage.daily, "all", "2026-12-21").map((d) => d.day)).toEqual(["2026-12-20","2026-12-21"]);
    expect(fillDays([], "all", "2026-12-21")).toEqual([]);
  });
  it("월이 바뀌는 구간도 이어진다", () =>
    expect(fillDays([], "7d", "2027-01-02")[0].day).toBe("2026-12-27"));
});

describe("budgetLevel", () => {
  it("예산이 없거나 0이면 null", () => {
    expect(budgetLevel(0.92, null)).toBeNull();
    expect(budgetLevel(0.92, 0)).toBeNull();
  });
  it("80% 초과 warn, 100% 초과 danger", () => {
    expect(budgetLevel(16, 20)?.level).toBe("ok");
    expect(budgetLevel(16.01, 20)?.level).toBe("warn");
    expect(budgetLevel(20.01, 20)?.level).toBe("danger");
  });
});

it("purposeLabel", () => {
  expect(purposeLabel("fill")).toBe("PR 생성(설정 채우기)");
  expect(purposeLabel("prompt_draft")).toBe("봇 프롬프트 초안");
  expect(purposeLabel("new_thing")).toBe("new_thing");
});

describe("ClaudeUsageSection", () => {
  it("카드 · 예산 바 · 용도 표 · 안내 문구를 보여 준다", () => {
    render(<ClaudeUsageSection usage={mockClaudeUsage} today="2026-12-21" />);
    expect(screen.getByText("$1.14")).toBeInTheDocument();
    expect(screen.getByText("42회")).toBeInTheDocument();
    expect(screen.getByText("입력 31만 / 출력 5.2만")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
    expect(screen.getByText("PR 생성(설정 채우기)")).toBeInTheDocument();
    expect(screen.getByText(/Anthropic Console\(console\.anthropic\.com\)/)).toBeInTheDocument();
    expect(screen.queryByText(/단가를 모르는 모델/)).not.toBeInTheDocument();
  });
  it("예산이 없으면 바 대신 이번 달 금액만", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, month: { estimatedCostUsd: 0.92, budgetUsd: null } }} today="2026-12-21" />);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("이번 달 예상 비용 $0.92")).toBeInTheDocument();
  });
  it("단가 모르는 모델 경고", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, unpricedModels: ["a", "b"] }} today="2026-12-21" />);
    expect(screen.getByText("단가를 모르는 모델이 있어요: a, b")).toBeInTheDocument();
  });
  it("전체 기간에 기록이 없으면 빈 문구", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, period: "all", daily: [] }} today="2026-12-21" />);
    expect(screen.getByText("이 기간에 사용한 기록이 없어요")).toBeInTheDocument();
  });
  it("불러오기 실패(null)면 한 줄 안내, 안내 문구는 그대로", () => {
    render(<ClaudeUsageSection usage={null} today="2026-12-21" />);
    expect(screen.getByText("사용량을 불러오지 못했어요")).toBeInTheDocument();
    expect(screen.getByText(/Anthropic Console/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run src/app/admin/_components/claude-usage.test.tsx` → FAIL (모듈 없음)
- [ ] **Step 3: 구현** — 위 규칙대로. 차트 기간은 `usage.period`를 쓴다. `--app-warn` 변수 추가.
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat: 어드민 Claude 사용량 영역 (카드 · 예산 바 · 일별 차트 · 용도 표)"`

---

### Task 3: 대시보드에 붙이고 기간 선택 공유

**Files:**
- Modify: `src/app/admin/page.tsx`
- Modify: `src/app/admin/_components/admin-dashboard.tsx`
- Test: `src/app/admin/_components/admin-dashboard.test.tsx`

**Interfaces:**
- Consumes: `getClaudeUsage`, `ClaudeUsageSection`
- Produces: `AdminDashboard({ initialStats, initialUsage, today }: { initialStats: AdminStats; initialUsage: ClaudeUsage | null; today: string })`

규칙:
- `page.tsx`: `Promise.all([getAdminStats("all"), getClaudeUsage("all").catch(() => null)])`, `today = new Date().toISOString().slice(0, 10)`.
- `choose(next)`: 요청 번호를 `useRef`로 올리고, `Promise.allSettled`로 두 함수를 같이 부른다. 응답이 왔을 때 번호가 최신이 아니면 무시한다. 현황이 실패하면 지금처럼 기존 값을 둔다. 사용량이 실패하면 `null`로 둔다.
- `ClaudeUsageSection`은 현황의 `empty` 분기 **밖**, 최근 목록 아래(`mt-[41px]`)에 둔다. 현황이 비어도 사용량은 보인다.

- [ ] **Step 1: 실패하는 테스트 작성** (기존 render 호출에 `initialUsage={mockClaudeUsage} today="2026-12-21"` 추가)

```ts
it("현황 아래에 Claude 사용량이 보인다", async () => {
  render(<AdminDashboard initialStats={await getAdminStats("all")} initialUsage={mockClaudeUsage} today="2026-12-21" />);
  expect(screen.getByText("Claude 사용량")).toBeInTheDocument();
});

it("기간을 바꾸면 사용량도 그 기간으로 다시 받는다", async () => {
  const spy = vi.spyOn(adminApi, "getClaudeUsage");
  render(<AdminDashboard initialStats={await getAdminStats("all")} initialUsage={mockClaudeUsage} today="2026-12-21" />);
  await userEvent.click(screen.getByRole("radio", { name: "7일" }));
  expect(spy).toHaveBeenCalledWith("7d");
});

it("사용량만 실패해도 현황 기간은 바뀌고 실패 안내가 뜬다", async () => {
  vi.spyOn(adminApi, "getClaudeUsage").mockRejectedValue(new Error("x"));
  render(<AdminDashboard initialStats={await getAdminStats("all")} initialUsage={mockClaudeUsage} today="2026-12-21" />);
  await userEvent.click(screen.getByRole("radio", { name: "7일" }));
  expect(await screen.findByText("사용량을 불러오지 못했어요")).toBeInTheDocument();
  expect(screen.getByText("최근 7일 기준이에요.")).toBeInTheDocument();
});

it("늦게 온 이전 기간 응답은 무시한다", async () => {
  let resolve30!: (u: ClaudeUsage) => void;
  vi.spyOn(adminApi, "getClaudeUsage").mockImplementation((p) =>
    p === "30d" ? new Promise((r) => (resolve30 = r)) : Promise.resolve({ ...mockClaudeUsage, period: "7d", requests: 7 }));
  render(<AdminDashboard initialStats={await getAdminStats("all")} initialUsage={mockClaudeUsage} today="2026-12-21" />);
  await userEvent.click(screen.getByRole("radio", { name: "30일" }));
  await userEvent.click(screen.getByRole("radio", { name: "7일" }));
  expect(await screen.findByText("7회")).toBeInTheDocument();
  await act(async () => resolve30({ ...mockClaudeUsage, requests: 30 }));
  expect(screen.getByText("7회")).toBeInTheDocument();
});
```
(`import * as adminApi from "@/lib/api/admin"`. ESM 네임스페이스에 `vi.spyOn`이 안 붙으면 파일 위에서 `vi.mock("@/lib/api/admin", async (orig) => ({ ...(await orig()), getClaudeUsage: vi.fn(...) }))`로 바꾼다 — 기본 구현은 실제 함수로 넘긴다. `userEvent`가 없으면 `fireEvent.click` + `findBy` 사용. 각 테스트 뒤 mock 초기화.)

- [ ] **Step 2: 실패 확인** — `npx vitest run src/app/admin/_components/admin-dashboard.test.tsx` → FAIL
- [ ] **Step 3: 구현** — 위 규칙대로.
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS
- [ ] **Step 5: 전체 확인** — `npm test && npm run typecheck && npm run lint && npm run build` → 모두 통과 (build는 `cacheComponents` 규칙 확인용)
- [ ] **Step 6: 커밋** — `git commit -m "feat: 어드민 대시보드에 Claude 사용량 붙이기 (기간 선택 공유)"`
