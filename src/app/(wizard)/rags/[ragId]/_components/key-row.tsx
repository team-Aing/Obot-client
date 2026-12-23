import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "cn";

async function envLine(name: string, getKey: () => Promise<{ key: string } | null>) {
  const found = await getKey();
  if (!found) throw new Error(`no ${name}`);
  return `${name}=${found.key}`;
}

async function copyWhenReady(text: Promise<string>) {
  // 옛 Firefox 에는 ClipboardItem 이 없다
  if (!("ClipboardItem" in window)) return navigator.clipboard.writeText(await text);
  // Safari 는 키를 받아 온 뒤에 쓰면 막는다: 누른 순간 write 를 부르고 내용은 나중에 채운다
  const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
}

const FOCUS_RING = "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

/** OBot 키 한 줄. 복사하면 .env 에 붙여 넣을 `이름=값` 이 담긴다 */
export function KeyRow({
  name,
  masked,
  getKey,
  onToast,
  onReissue,
}: {
  name: string;
  masked: string;
  getKey: () => Promise<{ key: string } | null>;
  onToast: (toast: { message: string; tone?: "error" }) => void;
  onReissue: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [copying, setCopying] = useState(false);

  async function handleCopy() {
    setCopying(true);
    try {
      await copyWhenReady(envLine(name, getKey));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      onToast({ message: `${name}를 복사했어요` });
    } catch {
      onToast({ message: "키를 복사하지 못했어요. 잠시 뒤 다시 해 주세요.", tone: "error" });
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-app-divider py-[15px] pr-[18.9px] pl-[22.7px]">
      <div className="min-w-[160px] flex-1">
        <p className="text-[17.03px] font-medium text-app-text">{name}</p>
        <p className="mt-[5px] truncate text-[13.25px] text-app-muted">{masked}</p>
      </div>
      {/* 자주 쓰는 복사는 채운 버튼, 지금 키가 멈추는 재발급은 글자만 둬서 덜 눈에 띄게 */}
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onReissue}
          aria-label={`${name} 재발급`}
          className={cn("h-9 rounded-[10px] px-3 text-[13.25px] font-medium text-app-muted hover:text-app-text", FOCUS_RING)}
        >
          재발급
        </button>
        <button
          type="button"
          onClick={handleCopy}
          disabled={copying}
          aria-label={`${name} 복사`}
          className={cn(
            "flex h-9 w-[84px] items-center justify-center gap-1.5 rounded-[10px] bg-app-chip text-[13.25px] font-semibold text-app-text",
            FOCUS_RING,
          )}
        >
          {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          {copied ? "복사됨" : "복사"}
        </button>
      </div>
    </div>
  );
}
