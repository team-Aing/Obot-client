# OBot 도우미 채팅 구현 계획

**Spec:** `docs/superpowers/specs/2026-12-22-guide-chat-design.md`

## Review Focus
- 띄어쓰기 · 대소문자가 다른 질문 → 같은 답
- 빈 질문 → 보내지 않음
- 모르는 질문 → 모른다고 답함
- 답을 못 받음 → 채팅창 안에서 알리고 다시 물을 수 있음
- 키보드 → 열면 입력칸, Esc 로 닫으면 버튼으로 초점 이동

## Tasks
- [x] 1. `lib/guide.ts` `findGuideAnswer(question: string): string`, `lib/api/guide.ts` `askGuide(question: string): Promise<string>` (테스트 먼저)
- [x] 2. `components/guide-chat.tsx` `GuideChat()` (테스트 먼저)
- [x] 3. `(marketing)/page.tsx`, `(app)/layout.tsx`, 새 `(wizard)/layout.tsx` 에 넣기
- [x] 4. test · typecheck · lint · build, 라이트 · 다크 · 모바일 화면 확인
