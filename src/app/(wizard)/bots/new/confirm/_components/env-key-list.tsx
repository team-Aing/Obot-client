import Image from "next/image";

export const LLM_KEYS = [
  { name: "ANTHROPIC_API_KEY", hint: "Claude 쓸 때" },
  { name: "OPENAI_API_KEY", hint: "GPT 쓸 때" },
  { name: "OBOT_LLM_KEY", hint: "OBot LLM 쓸 때 · 무료" }, // 키 이름은 백엔드와 확정 필요
];

export type EmbedKeyRow = { name: string; hint: string; masked?: string };

// Figma "pr생성" (356:179, 옛 키 영역 대안 A) · Env keys · 목록
export function EnvKeyList({ embedKey, onCopyEmbedKey }: { embedKey: EmbedKeyRow; onCopyEmbedKey?: () => void }) {
  return (
    <div className="divide-y divide-app-divider overflow-hidden rounded-[10px] bg-app-surface">
      <div className="flex items-center justify-between gap-4 py-3 pr-3.5 pl-[18px]">
        <div className="flex flex-col gap-[3px] whitespace-nowrap">
          <span className="font-mono text-xs text-app-text">{embedKey.name}</span>
          <span className="text-[11px] text-app-faint">{embedKey.hint}</span>
        </div>
        {embedKey.masked !== undefined && (
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-mono text-[11.5px] text-app-body">{embedKey.masked}</span>
            <button
              type="button"
              onClick={onCopyEmbedKey}
              aria-label={`${embedKey.name} 복사`}
              className="flex size-[26px] shrink-0 items-center justify-center rounded-[6px] bg-canvas"
            >
              <Image unoptimized src="/icons/copy-sm.svg" alt="" width={11.5} height={12.125} />
            </button>
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5 bg-pr-bg px-[18px] py-2 text-[11px] whitespace-nowrap">
        <span className="font-semibold text-app-body">답변 LLM</span>
        <span className="text-app-faint">쓰는 것 하나만 채워요</span>
      </div>
      {LLM_KEYS.map((key) => (
        <div key={key.name} className="flex items-center justify-between gap-4 px-[18px] py-3.5 text-xs whitespace-nowrap">
          <span className="font-mono text-app-text">{key.name}</span>
          <span className="text-app-faint">{key.hint}</span>
        </div>
      ))}
    </div>
  );
}
