<div align="center">

<img src="./public/brand/mark.svg" alt="OBot" width="92" />

<h1>OBot Client</h1>

<p><b>데이터 파일 하나로, 레포에 챗봇을.</b></p>

<p>
OBot 웹 서비스의 프론트엔드 레포지토리입니다.<br/>
사용자는 이 화면에서 봇을 만들고, 데이터를 올리고, 자신의 GitHub 레포로 챗봇 PR을 받습니다.
</p>

<p>
<a href="https://obot.https.gsmsv.site"><b>Website</b></a> ·
<a href="https://github.com/team-Aing/Obot-Server"><b>Obot-Server</b></a> ·
<a href="#quick-start"><b>Quick Start</b></a> ·
<a href="#pages"><b>Pages</b></a> ·
<a href="#project-structure"><b>Structure</b></a> ·
<a href="#conventions"><b>Conventions</b></a>
</p>

<p>
<a href="https://github.com/team-Aing/Obot-client/actions/workflows/ci.yml"><img src="https://github.com/team-Aing/Obot-client/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
<img src="https://img.shields.io/badge/Next.js-16-000000?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js" />
<img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black" alt="React" />
<img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript" />
<img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
<img src="https://img.shields.io/badge/shadcn%2Fui-Base_UI-18181B?style=flat&logo=shadcnui&logoColor=white" alt="shadcn/ui" />
<img src="https://img.shields.io/badge/Vitest-tested-6E9F18?style=flat&logo=vitest&logoColor=white" alt="Vitest" />
</p>

<a href="https://obot.https.gsmsv.site"><img src="./src/app/opengraph-image.png" alt="OBot: 데이터 파일 하나로, 레포에 챗봇을." width="800" /></a>

</div>

<br/>

## About

**OBot**은 문서만 올리면 RAG 챗봇 세팅을 만들어 사용자의 GitHub 레포에 Pull Request로 보내 주는 서비스입니다.
이 레포는 사용자가 직접 만나는 **웹 화면**을 담당합니다.

```mermaid
flowchart LR
    A["사용자"] --> B["OBot Client<br/>Next.js"]
    B -->|"REST API /api/v1"| C["OBot Server"]
    C -->|"Pull Request"| D["사용자 GitHub 레포"]
```

| 레포 | 역할 |
|---|---|
| **Obot-client** (this) | 랜딩 · 로그인 · 봇 만들기 · RAG / 봇 관리 · 관리자 화면 |
| [**Obot-Server**](https://github.com/team-Aing/Obot-Server) | 인증 · RAG 세팅 생성 · PR 생성 · 임베딩 / LLM API |
| [**Obot-chatbot**](https://github.com/team-Aing/Obot-chatbot) | 화면 안 "OBot 도우미"의 답변 챗봇 (OBot Server를 거쳐 호출) |

<br/>

## Pages

| 경로 | 라우트 그룹 | 화면 |
|---|---|---|
| `/` | `(marketing)` | 서비스 소개 메인. 로그인한 뒤에도 열립니다 |
| `/login` | `(marketing)` | GitHub 로그인 |
| `/signup` | `(marketing)` | GitHub 인증 직후 계정을 만드는 화면 |
| `/terms` · `/privacy` | `(marketing)` | 이용약관 · 개인정보 처리방침 |
| `/welcome` | `(app)` | 가입 완료 |
| `/bots` | `(app)` | 봇 목록 · 관리 |
| `/rags` | `(app)` | 나의 RAG 목록 |
| `/settings` | `(app)` | 설정 |
| `/bots/new/*` | `(wizard)` | 봇 만들기 6단계 (아래) |
| `/bots/[botId]` | `(wizard)` | 봇 수정 |
| `/rags/[ragId]` | `(wizard)` | RAG 상세 — 문서 추가 · 교체 · 삭제, OBot 키, 변경사항 PR |
| `/admin` | `admin` | 서비스 현황 — 통계 · Claude 예상 비용 · 최근 생성 목록 |
| `/admin/users` · `/admin/contents` · `/admin/keys` · `/admin/failures` | `admin` | 사용자 · 봇과 데이터 · 키 관리, 실패 기록 |
| `/suspended` | | 정지된 계정에 이유를 보여 주는 화면 |

**봇 만들기:** `input` 입력 → `prompt` 다듬기 → `embedding` 임베딩 → `docs` 문서 업로드 → `repo` 레포 선택 → `confirm` PR 생성

데이터(RAG)만 따로 만드는 화면은 없습니다. 예전 주소 `/rags/new/*`는 봇 만들기로 이동합니다.

> [!NOTE]
> 로그인 여부에 따른 리다이렉트는 `src/proxy.ts`에서 처리합니다. (Next.js 16에서 `middleware.ts` 대신 사용)

<br/>

## Tech Stack

| 분류 | 기술 |
|---|---|
| Framework | Next.js 16 (App Router) · React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 · tw-animate-css · next-themes |
| UI | shadcn/ui (Base UI) · lucide-react |
| Testing | Vitest · Testing Library · jsdom |

<br/>

## Quick Start

Node.js 26을 기준으로 합니다 (CI와 배포 이미지).

```bash
npm ci
npm run dev     # http://localhost:3000
```

### 환경 변수

| 변수 | 필수 | 설명 |
|---|:---:|---|
| `NEXT_PUBLIC_API_BASE_URL` | | OBot Server API 주소. 운영은 `/api/v1`. 빌드할 때 코드에 박힙니다 |
| `API_INTERNAL_URL` | | 서버 렌더링에서만 쓰는 API 주소 (운영에서는 같은 서버의 API로 바로 연결) |
| `NEXT_PUBLIC_MOCK_SCENARIO` | | `sample`이면 mock 데이터에 RAG · 봇 예시를 채웁니다 |
| `NEXT_PUBLIC_GITHUB_APP_NAME` | | 레포 연결에 쓰는 GitHub App 이름, 기본값 `obot-bot` |

> [!TIP]
> `NEXT_PUBLIC_API_BASE_URL`이 없으면 모든 API 함수가 `src/lib/mocks.ts`의 mock 데이터를 반환합니다.
> 백엔드 없이도 전체 화면을 바로 확인할 수 있습니다.

### Scripts

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm start` | 프로덕션 서버 실행 |
| `npm test` | 테스트 1회 실행 |
| `npm run test:watch` | 테스트 감시 모드 |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | 린트 검사 |

<br/>

## Project Structure

```
src/
├── app/
│   ├── (marketing)/      # 로그인 전 — 메인, 로그인, 가입, 약관
│   ├── (app)/            # 로그인 후 — 헤더 있는 화면 (bots, rags, settings, welcome)
│   ├── (wizard)/         # 헤더 없는 화면 (봇 만들기, 봇 수정, RAG 상세)
│   ├── admin/            # 관리자 페이지
│   ├── suspended/        # 계정 정지 안내
│   ├── opengraph-image.png · robots.ts · sitemap.ts   # 링크 미리보기 · 검색 엔진
│   ├── layout.tsx        # 루트 레이아웃
│   └── globals.css       # 테마 변수 (:root / .dark)
├── components/
│   ├── ui/               # 여러 화면에서 반복되는 공용 UI (shadcn/ui)
│   ├── layout/           # 메인 상단바 · 하단
│   ├── guide-chat.tsx    # OBot 도우미
│   └── wizard.tsx        # 위저드 입력값 공유 (useWizardDraft)
├── lib/
│   ├── api/              # 백엔드 호출 (이곳에서만)
│   ├── mocks.ts          # API 미연결 시 mock 데이터
│   ├── types.ts          # API 응답 타입
│   ├── site.ts           # 사이트 주소 · 소개 문구 (검색 · 미리보기용)
│   └── utils.ts
└── proxy.ts              # 인증 리다이렉트
```

<br/>

## Conventions

### API
- 백엔드 호출은 **`src/lib/api/*`에서만** 합니다.
- 응답 타입은 `src/lib/types.ts`에 둡니다.
- API가 준비되면 **함수 안쪽만 교체**합니다. 화면 코드는 바뀌지 않습니다.

### Components
- `components/ui/`에는 **여러 화면에서 반복되는 모양만** 둡니다. 파일명은 shadcn 규칙대로 소문자 kebab-case.
- 화면 전용 코드는 `page.tsx` 안에 둡니다. 200~300줄을 넘으면 옆에 `_components/`를 만듭니다.
- 두 화면 이상에서 쓰면 `components/`로 옮깁니다.

### Wizard & Theme
- 위저드 입력값은 `components/wizard.tsx`의 `useWizardDraft<T>()`로 공유하고, 타입은 각 위저드의 `draft.ts`에 둡니다.
- 색상은 `globals.css`의 `:root` / `.dark` 변수로만 지정하고, 테마 전환은 `next-themes`로 합니다.

<details>
<summary><b>Next.js 16 주의점</b></summary>
<br/>

- `cacheComponents: true` — `params`, `cookies()`, `usePathname()` 같은 동적 접근은 `<Suspense>` 안에 있어야 합니다 (`loading.tsx`도 가능). 빌드가 *"uncached or runtime data"* 오류로 실패하면 이 규칙 때문입니다.
- `page.tsx` / `layout.tsx`는 default export와 Next 예약 export(`metadata` 등)만 내보낼 수 있습니다. 공유할 값은 다른 파일로 뺍니다.
- 페이지 props 타입은 전역 `PageProps<"/rags/[ragId]">`, `LayoutProps<"/">`를 씁니다 (`npx next typegen`으로 생성).

</details>

<br/>

## Testing

- **Vitest + jsdom + Testing Library**, 테스트 파일은 대상 옆에 `*.test.ts(x)`로 둡니다.
- 테스트 대상은 `lib/api` 함수와 클라이언트 컴포넌트입니다. (async Server Component는 Vitest 미지원)
- JSX는 `@vitejs/plugin-react` 대신 `vitest.config.mts`의 oxc 설정으로 변환합니다.

<br/>

## Deploy

`main`에 머지되고 CI를 통과하면 운영 서버가 약 2분마다 새 커밋을 확인해 자동으로 빌드하고 배포합니다 (`deploy/auto-deploy-web.sh`).
**`main` 머지는 곧 운영 배포입니다.** 컨테이너 구성은 [Obot-Server](https://github.com/team-Aing/Obot-Server)의 `docker-compose.yml`에 있습니다.

<br/>

## Contributing

작업을 마치기 전에 아래 검사를 **모두 통과**시켜 주세요.

```bash
npm test && npm run typecheck && npm run lint && npm run build
```

새 기능은 **brainstorming → writing-plans → 구현(TDD)** 순서로 진행합니다.
버그 제보와 기능 제안은 [Issues](https://github.com/team-Aing/Obot-client/issues)로 남겨 주세요.

<br/>

<div align="center">
<sub>Built by <a href="https://github.com/team-Aing">team-Aing</a></sub>
</div>
