# 어드민 Claude 사용량 · 예상 비용 (짧은 설계)

## 왜

OBot이 Claude(PR 설정 채우기 · 봇 프롬프트 초안)에 쓰는 돈을 어드민이 직접 보고, 월 예산을 넘기 전에 알아채게 한다.
백엔드 요청서 기준 API: `GET /admin/claude-usage?period=7d|30d|all` (서버 레포에는 2026-12-21 기준 아직 없음, 요청서 형식을 따른다).

## 목표 / 비목표

- 목표: `/admin` "서비스 현황" 아래에 사용량 영역 추가. 카드 3개 · 이번 달 예산 바 · 일별 막대 차트 · 용도별 표 · 안내 문구(필수) · 단가 모르는 모델 경고.
- 비목표: 별도 라우트, 실제 청구 금액 표시(Anthropic Console 몫), 차트 라이브러리 추가.
- 반(反)목표: 예상 비용을 실제 청구 금액처럼 보이게 하는 것. 안내 문구는 항상 보인다.

## 접근 방식

- A. `/admin` 한 페이지, 기간 선택 하나가 현황과 사용량을 같이 바꾼다 ← **선택** (어느 기간 숫자인지 헷갈리지 않는다)
- B. `/admin/claude-usage` 별도 화면: 사용자가 `/admin` 아래에 붙이라고 해서 제외
- 차트: div 막대 ← **선택**. recharts 등은 막대 하나짜리 차트에 비해 무겁다.

## 정한 것

- 위치: `/admin` 페이지 아래 (사용자 결정). 스타일은 기존 어드민 카드(`bg-bot-card`, 둥근 19.16px)와 같게 (사용자 결정).
- 기간: 기존 `PERIODS` 선택 하나를 같이 쓴다. 처음엔 지금처럼 "전체". 기간을 바꾸면 `getAdminStats`와 `getClaudeUsage`를 같이 다시 부른다. (Claude 판단)
- API: `getClaudeUsage(period)`를 `src/lib/api/admin.ts`에, 타입 `ClaudeUsage`를 `src/lib/types.ts`에. 응답 키는 `client.ts`가 camelCase로 바꾼다. 목업은 요청서 응답 예시 그대로.
- 숫자: `toLocaleString()`, 달러는 `$` + 소수 둘째 자리. 토큰 카드는 기존 `nf`(compact, "31만 / 5.2만").
- 예산 바: `month.estimatedCostUsd ÷ month.budgetUsd`. 80% 초과 경고 색(새 변수 `--app-warn`, `:root`·`.dark`), 100% 초과 `--app-danger`. 바 폭은 100%에서 멈춘다. `budgetUsd`가 null이면 "이번 달 예상 비용 $0.92"만.
- 일별 차트: 빈 날짜는 0으로 채운다 (UTC). 7d/30d는 오늘(UTC)부터 거꾸로 7·30일, all은 `daily` 첫 날부터 오늘까지. `daily`가 비면 차트 대신 빈 문구. 날짜가 많으면 가로 스크롤.
- 용도 이름: fill → "PR 생성(설정 채우기)", prompt_draft → "봇 프롬프트 초안", 그 외는 원래 값.
- `unpricedModels`가 있으면 "단가를 모르는 모델이 있어요: a, b" 한 줄.
- 화면 코드: `src/app/admin/_components/claude-usage.tsx` (+ 테스트). 날짜 채우기 · 예산 단계 같은 순수 함수는 같은 파일에서 export해 테스트한다.
- 에러: 401/403은 기존 어드민 레이아웃·`client.ts` 처리를 따른다.

## 빌더 몫

- 막대 높이 · 간격, 경고 색의 정확한 값, 빈 상태 문구 표현.
