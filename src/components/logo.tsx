// Figma "로고 가이드 · 상단 바에서": 작은 봇 마크(21px) + OBot 워드마크
// 마크는 라이트/다크 버전 SVG를 테마에 맞춰 하나만 보여준다
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- 고정 크기 SVG 로고 */}
      <img src="/brand/mark-sm.svg" alt="" width={21} height={21.63} className="dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element -- 고정 크기 SVG 로고 */}
      <img src="/brand/mark-sm-dark.svg" alt="" width={21} height={21.63} className="hidden dark:block" />
      <span className="text-[17px] leading-normal font-bold text-logo-ink">OBot</span>
    </span>
  );
}
