// Figma "오봇 표정" (385:249): 화면 상태마다 다른 큐브 봇 얼굴 (빈 화면·로딩·완료·오류)
// 크기는 Figma 카드의 라이트 그림 크기, 다크 그림은 같은 크기로 맞춘다
const FACES = {
  default: { width: 106, height: 115 }, // 기본: 로고, 빈 목록, 첫 화면
  reading: { width: 118, height: 128 }, // 읽는 중: 문서 분석, PR 생성 로딩
  done: { width: 116, height: 124 }, // 다 됐어요: PR 생성 완료, 봇 저장
  oops: { width: 114, height: 130 }, // 앗: 파일 오류, 연결 실패
} as const;

export type BotMood = keyof typeof FACES;

export function BotFace({ mood }: { mood: BotMood }) {
  const { width, height } = FACES[mood];
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- 고정 크기 SVG 일러스트 */}
      <img src={`/brand/faces/${mood}.svg`} alt="" width={width} height={height} className="dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element -- 고정 크기 SVG 일러스트 */}
      <img src={`/brand/faces/${mood}-dark.svg`} alt="" width={width} height={height} className="hidden dark:block" />
    </>
  );
}
