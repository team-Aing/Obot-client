/* eslint-disable @next/next/no-img-element -- 고정 크기 SVG 로고 */
// Figma "오봇 가이드" (385:35) 기본 조합: 큐브 봇 마크 + OBot 워드마크
// 마크는 요청대로 높이 26px로 작게, 가로는 큐브 비율(92:99)대로
// 라이트/다크 마크를 둘 다 넣고 테마에 맞는 하나만 보여준다
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark width={24.2} height={26} />
      <span className="text-[25px] leading-none font-bold text-logo-ink">OBot</span>
    </span>
  );
}

// 마크만 따로 (로그인 · 가입 카드의 큰 마크, 관리자 헤더)
export function BrandMark({ width, height }: { width: number; height: number }) {
  return (
    <>
      <img src="/brand/mark.svg" alt="" width={width} height={height} className="dark:hidden" />
      <img src="/brand/mark-dark.svg" alt="" width={width} height={height} className="hidden dark:block" />
    </>
  );
}
