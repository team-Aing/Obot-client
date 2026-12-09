// 목록 · 설정 · 환영 화면이 서버에서 데이터를 받는 동안 (cacheComponents: 데이터를 기다리는 페이지는 Suspense 안에 있어야 빌드된다)
// 헤더와 배경(bg-canvas)은 (app) 레이아웃이 그리므로 본문 자리만 비워 둔다
export default function Loading() {
  return <div className="flex-1" />;
}
