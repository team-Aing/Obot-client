import Image from "next/image";

// Figma "obot-pr-card 2" (node 83:36): 히어로 오른쪽 PR 미리보기 그림.
// 그림이라 Figma 좌표 그대로 절대 배치한다 (680×400 고정).

const FILES = [
  { name: "obot_rag/", note: "고정 템플릿", top: 168.11, noteTop: 168.97, auto: false },
  { name: "obot_rag/data/config.json", note: "자동 생성", top: 212.93, noteTop: 213.79, auto: true },
  { name: "obot_rag/data/prompt.md", note: "자동 생성", top: 256.9, noteTop: 257.76, auto: true },
  { name: ".env.example", note: "키 이름만", top: 301.73, noteTop: 302.59, auto: false },
];

const DIVIDER_TOPS = [155.17, 199.14, 243.1, 287.93];

export function PrCard() {
  return (
    <div
      aria-hidden
      className="relative h-[400px] w-[680px] shrink-0 overflow-clip rounded-[22.41px] bg-pr-bg leading-[normal]"
    >
      {/* 헤더: Open 배지 · 제목 · 번호 */}
      <div className="absolute top-[30.17px] left-[34.48px] h-[25.86px] w-[80.17px] rounded-full bg-pr-open-bg" />
      <Image
        src="/landing/pr-open.svg"
        alt=""
        width={13.2}
        height={14.93}
        unoptimized
        className="absolute top-[36.07px] left-[47.28px] h-[14.93px] w-[13.2px] max-w-none"
      />
      <p className="absolute top-[35.35px] left-[67.24px] text-[12.93px] text-pr-green">Open</p>
      <p className="absolute top-[30.17px] left-[128.45px] text-[18.97px] font-bold text-pr-title">
        obot: RAG 챗봇 세팅 추가
      </p>
      <p className="absolute top-[31.9px] left-[354.31px] text-[17.24px] text-pr-muted">#12</p>
      <p className="absolute top-[75.86px] left-[34.48px] text-[12.93px] text-pr-meta">
        obot-app · obot/setup → main
      </p>

      {/* 변경된 파일 표 */}
      <div className="absolute top-[111.21px] left-[34.48px] h-[220.69px] w-[611.9px] rounded-[10.34px] bg-pr-table" />
      {DIVIDER_TOPS.map((top) => (
        <div
          key={top}
          className="absolute left-[34.48px] h-px w-[611.9px] bg-pr-divider"
          style={{ top }}
        />
      ))}
      <p className="absolute top-[125px] left-[52.59px] text-[12.07px] text-pr-meta">
        변경된 파일 5개
      </p>
      <p className="absolute top-[124.14px] right-[74.12px] text-right text-[12.93px] text-pr-green">
        +412
      </p>
      <p className="absolute top-[124.14px] right-[52.56px] text-right text-[12.93px] text-pr-red">
        -0
      </p>
      {FILES.map((file) => (
        <div key={file.name}>
          <p
            className="absolute left-[52.59px] text-[13.79px] text-pr-file"
            style={{ top: file.top }}
          >
            {file.name}
          </p>
          <p
            className={`absolute right-[52.56px] text-right text-[12.93px] ${file.auto ? "text-pr-purple" : "text-pr-meta"}`}
            style={{ top: file.noteTop }}
          >
            {file.note}
          </p>
        </div>
      ))}

      {/* 머지 가능 */}
      <Image
        src="/landing/check-circle.svg"
        alt=""
        width={16.06}
        height={16.06}
        unoptimized
        className="absolute top-[353.18px] left-[35.07px] size-[16.06px] max-w-none"
      />
      <Image
        src="/landing/check.svg"
        alt=""
        width={8.73}
        height={6.57}
        unoptimized
        className="absolute top-[357.93px] left-[38.96px] h-[6.57px] w-[8.73px] max-w-none"
      />
      <p className="absolute top-[352.59px] left-[60.34px] text-[13.79px] text-pr-green">
        머지할 수 있어요
      </p>
    </div>
  );
}
