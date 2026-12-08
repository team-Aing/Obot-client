// Figma "오봇 가이드" (385:35) 기본 조합: 큐브 봇 마크 + OBot 워드마크
// 마크는 요청대로 높이 26px로 작게, 가로는 큐브 비율(92:99)대로
// tone="auto": 테마에 맞춰 라이트/다크 마크 중 하나만 보여준다
// tone="light": 다크 디자인이 없는 밝은 화면(랜딩·로그인)용, 항상 라이트 로고
export function Logo({ tone = "auto" }: { tone?: "auto" | "light" }) {
  const light = tone === "light";
  return (
    <span className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- 고정 크기 SVG 로고 */}
      <img src="/brand/mark.svg" alt="" width={24.2} height={26} className={light ? undefined : "dark:hidden"} />
      {!light && (
        // eslint-disable-next-line @next/next/no-img-element -- 고정 크기 SVG 로고
        <img src="/brand/mark-dark.svg" alt="" width={24.2} height={26} className="hidden dark:block" />
      )}
      <span
        className={`text-[25px] leading-none font-bold ${light ? "text-logo-ink-light" : "text-logo-ink"}`}
      >
        OBot
      </span>
    </span>
  );
}
