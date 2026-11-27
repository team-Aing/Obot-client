# Obot-client

Next.js (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui (Base UI)

## 시작하기

```bash
npm install
npm run dev   # http://localhost:3000
```

## 구조

```
src/
  app/
    (marketing)/   # 랜딩/소개 페이지 (헤더·푸터 레이아웃)  →  /
    (auth)/login/  # 로그인                                →  /login
    (app)/         # 로그인 후 앱 화면 (사이드바 레이아웃)
      dashboard/   #                                       →  /dashboard
  components/
    ui/            # shadcn/ui 컴포넌트 (npx shadcn@latest add <name>)
    layout/        # 헤더, 푸터 등
  lib/
```
