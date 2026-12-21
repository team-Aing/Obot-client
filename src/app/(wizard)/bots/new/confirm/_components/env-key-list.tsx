import Image from "next/image";

export const LLM_KEYS = [
  { name: "ANTHROPIC_API_KEY", hint: "Claude 쓸 때" },
  { name: "OPENAI_API_KEY", hint: "GPT 쓸 때" },
  { name: "OBOT_LLM_KEY", hint: "OBot LLM 쓸 때 · 무료" },
];

export type EmbedKeyRow = { name: string; hint: string; masked?: string };

/** OBOT_LLM_KEY 줄: 값이 없으면 "발급" 버튼, 받았으면 가린 값 + 복사 버튼 */
export type LlmKeyRow = { masked?: string; issuing?: boolean; onIssue?: () => void; onCopy?: () => void };

// 이름 · 설명 왼쪽, 가린 값 · 복사 버튼 오른쪽 (Figma "pr생성" 356:179 의 OBOT_EMBED_KEY 줄)
function KeyValueRow({ name, hint, masked, onCopy }: { name: string; hint: string; masked?: string; onCopy?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 pr-3.5 pl-[18px]">
      <div className="flex flex-col gap-[3px] whitespace-nowrap">
        <span className="font-mono text-xs text-app-text">{name}</span>
        <span className="text-[11px] text-app-faint">{hint}</span>
      </div>
      {masked !== undefined && (
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-[11.5px] text-app-body">{masked}</span>
          <button
            type="button"
            onClick={onCopy}
            aria-label={`${name} 복사`}
            className="flex size-[26px] shrink-0 items-center justify-center rounded-[6px] bg-canvas"
          >
            <Image unoptimized src="/icons/copy-sm.svg" alt="" width={11.5} height={12.125} />
          </button>
        </div>
      )}
    </div>
  );
}

// Figma "pr생성" (356:179, 옛 키 영역 대안 A) · Env keys · 목록
export function EnvKeyList({
  embedKey,
  onCopyEmbedKey,
  llmKey,
}: {
  embedKey: EmbedKeyRow;
  onCopyEmbedKey?: () => void;
  llmKey?: LlmKeyRow;
}) {
  return (
    <div className="divide-y divide-app-divider overflow-hidden rounded-[10px] bg-app-surface">
      <KeyValueRow name={embedKey.name} hint={embedKey.hint} masked={embedKey.masked} onCopy={onCopyEmbedKey} />
      <div className="flex items-center gap-1.5 bg-pr-bg px-[18px] py-2 text-[11px] whitespace-nowrap">
        <span className="font-semibold text-app-body">답변 LLM</span>
        <span className="text-app-faint">쓰는 것 하나만 채워요</span>
      </div>
      {LLM_KEYS.map((key) =>
        key.name === "OBOT_LLM_KEY" && llmKey?.masked ? (
          <KeyValueRow
            key={key.name}
            name={key.name}
            hint="OBot LLM 키 · 값까지 채워 뒀어요"
            masked={llmKey.masked}
            onCopy={llmKey.onCopy}
          />
        ) : (
          <div key={key.name} className="flex items-center justify-between gap-4 px-[18px] py-3.5 text-xs whitespace-nowrap">
            <span className="font-mono text-app-text">{key.name}</span>
            <span className="flex items-center gap-3">
              <span className="text-app-faint">{key.hint}</span>
              {key.name === "OBOT_LLM_KEY" && llmKey?.onIssue && (
                <button
                  type="button"
                  onClick={llmKey.onIssue}
                  disabled={llmKey.issuing}
                  className="text-[11px] font-semibold text-app-accent disabled:opacity-50"
                >
                  발급
                </button>
              )}
            </span>
          </div>
        ),
      )}
    </div>
  );
}
