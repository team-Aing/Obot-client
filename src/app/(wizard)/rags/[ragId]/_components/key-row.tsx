import { useState } from "react";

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

/** OBot 키 한 줄. 복사하면 .env 에 붙여 넣을 `이름=값` 이 담긴다 */
export function KeyRow({
  name,
  masked,
  getKey,
  onToast,
  children,
}: {
  name: string;
  masked: string;
  getKey: () => Promise<{ key: string } | null>;
  onToast: (toast: { message: string; tone?: "error" }) => void;
  children?: React.ReactNode;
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
    <div className="flex items-center gap-[13.3px] border-b border-app-divider py-[15px] pr-[18.9px] pl-[22.7px]">
      <div className="min-w-0 flex-1">
        <p className="text-[17.03px] font-medium text-app-text">{name}</p>
        <p className="mt-[5px] truncate text-[13.25px] text-app-muted">{masked}</p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        disabled={copying}
        aria-label={`${name} 복사`}
        className="flex h-[35.95px] min-w-[56.77px] shrink-0 items-center justify-center rounded-full bg-app-mint-soft px-3 text-sm font-semibold text-app-purple"
      >
        {copied ? "복사됨" : "복사"}
      </button>
      {children}
    </div>
  );
}
