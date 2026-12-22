import Image from "next/image";

export const LLM_KEYS = [
  { name: "ANTHROPIC_API_KEY", hint: "Claude 쓸 때" },
  { name: "OPENAI_API_KEY", hint: "GPT 쓸 때" },
  { name: "GEMINI_API_KEY", hint: "Gemini 쓸 때" },
  { name: "OBOT_LLM_KEY", hint: "OBot LLM 쓸 때 · 무료" },
];

export type EmbedKeyRow = { name: string; hint: string; masked?: string };

/** OBOT_LLM_KEY 줄: 값이 없으면 "무료 발급" 버튼, 받았으면 가린 값 + 복사 버튼 */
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

// 아직 받지 않은 OBot LLM 키: Claude · GPT 키가 없는 사람이 놓치지 않게 줄 전체를 강조한다 (피그마에 없음)
function IssueRow({ name, issuing, onIssue }: { name: string; issuing?: boolean; onIssue: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-app-mint-soft py-3 pr-3.5 pl-[18px]">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-mono text-xs font-semibold text-app-text">{name}</span>
        <span className="text-xs leading-[1.4] break-keep text-app-body">Claude · GPT · Gemini 키가 없으면 이걸 쓰세요</span>
      </div>
      <button
        type="button"
        onClick={onIssue}
        disabled={issuing}
        className="h-9 shrink-0 rounded-[8px] bg-app-btn px-3.5 text-[13px] font-semibold text-white disabled:opacity-50 dark:bg-app-mint-btn dark:text-app-mint-ink"
      >
        {issuing ? "발급 중…" : "무료 발급"}
      </button>
    </div>
  );
}

// Figma "pr생성" (356:179, 옛 키 영역 대안 A) · Env keys · 목록
export function EnvKeyList({
  embedKeys,
  onCopyEmbedKey,
  llmKey,
}: {
  embedKeys: EmbedKeyRow[];
  onCopyEmbedKey?: () => void;
  llmKey?: LlmKeyRow;
}) {
  return (
    <div className="divide-y divide-app-divider overflow-hidden rounded-[10px] bg-app-surface">
      {embedKeys.map((key) => (
        <KeyValueRow key={key.name} name={key.name} hint={key.hint} masked={key.masked} onCopy={onCopyEmbedKey} />
      ))}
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
        ) : key.name === "OBOT_LLM_KEY" && llmKey?.onIssue ? (
          <IssueRow key={key.name} name={key.name} issuing={llmKey.issuing} onIssue={llmKey.onIssue} />
        ) : (
          <div key={key.name} className="flex items-center justify-between gap-4 px-[18px] py-3.5 text-xs whitespace-nowrap">
            <span className="font-mono text-app-text">{key.name}</span>
            <span className="text-app-faint">{key.hint}</span>
          </div>
        ),
      )}
    </div>
  );
}
