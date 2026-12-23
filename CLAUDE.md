@AGENTS.md

# OBot 프론트엔드

Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4 + shadcn(base-ui). 백엔드보다 화면을 먼저 만든다.

## 명령어

- `npm run dev`: 개발 서버
- `npm test`: Vitest 1회 실행 (`npm run test:watch`: 감시 모드)
- `npm run typecheck`, `npm run lint`, `npm run build`
- 작업을 끝냈다고 말하기 전에 test → typecheck → lint → build 를 모두 통과시킨다.

## 구조 규칙

- 라우트 그룹: `(marketing)` 로그인 전 · `(app)` 헤더 있는 로그인 후 화면 · `(wizard)` 헤더 없는 화면 (단계 화면 · RAG 상세) · `admin/`
- 로그인 후 첫 화면은 메인(`/`, 상단바만 로그인 후 메뉴로 바뀜, 대시보드 없음). 봇을 먼저 만들고, 그 봇이 쓸 데이터(RAG)는 봇 만들기 안에서 넣는다: `/bots/new/` 입력 → 프롬프트 → 임베딩 → 문서 → 레포 → PR. 따로 데이터를 만드는 화면은 없다. 인증 리다이렉트는 `src/proxy.ts`에서 한다 (Next 16에서 `middleware.ts` 대신 사용).
- 백엔드 호출은 `src/lib/api/*`에서만 한다. `NEXT_PUBLIC_API_BASE_URL`가 없으면 각 함수가 `src/lib/mocks.ts`를 반환한다. API가 나오면 함수 안쪽만 바꾼다.
- 응답 타입은 `src/lib/types.ts`에 둔다.
- `components/ui/`에는 여러 화면에서 반복되는 모양만 둔다. 파일명은 shadcn 규칙대로 소문자 kebab-case.
- 화면 전용 코드는 `page.tsx` 안에 둔다. 200~300줄을 넘으면 옆에 `_components/`를 만든다. 두 화면 이상에서 쓰면 `components/`로 옮긴다.
- 위저드 입력값은 `components/wizard.tsx`의 `useWizardDraft<T>()`로 공유한다. 타입은 각 위저드의 `draft.ts`에 둔다.
- 색상은 `globals.css`의 `:root` / `.dark` 변수로만 지정하고, 테마 전환은 `next-themes`로 한다.

## Next 16 주의점

- `cacheComponents: true`: `params`, `cookies()`, `usePathname()` 같은 동적 접근은 `<Suspense>` 안에 있어야 한다 (`loading.tsx`도 됨). 빌드가 "uncached or runtime data" 오류로 실패하면 이 규칙 때문이다.
- `page.tsx` / `layout.tsx`는 default export와 Next 예약 export(`metadata` 등)만 내보낼 수 있다. 공유할 값은 다른 파일로 뺀다.
- 페이지 props 타입은 전역 `PageProps<"/rags/[ragId]">`, `LayoutProps<"/">`를 쓴다 (`npx next typegen`으로 생성).

## 테스트

- Vitest + jsdom + Testing Library. 테스트는 대상 파일 옆에 `*.test.ts(x)`로 둔다.
- async Server Component는 Vitest가 지원하지 않는다. 테스트는 `lib/api` 함수와 클라이언트 컴포넌트를 대상으로 한다.
- `@vitejs/plugin-react`는 peer 의존성 충돌(@babel/core 8) 때문에 쓰지 않는다. JSX는 `vitest.config.mts`의 oxc 설정으로 변환한다.

## 워크플로

superpowers 플러그인이 프로젝트 설정으로 켜져 있다 (`.claude/settings.json`). 새 기능은 brainstorming → writing-plans → 실행 순서로, 구현은 test-driven-development로 진행한다.
