"use client";

import Image from "next/image";
import { cn } from "cn";
import type { DraftDocument } from "../../draft";

// Figma "문서 업로드" 문서 카드: 번호 · 문서 이름 · 빼기(X) · 파일 줄
export function DocCard({
  index,
  doc,
  onRename,
  onRemove,
  onPickFile,
}: {
  index: number;
  doc: DraftDocument;
  onRename: (name: string) => void;
  onRemove: () => void;
  onPickFile: () => void;
}) {
  const error = doc.status === "error";
  return (
    <li className="rounded-[17.76px] bg-app-surface px-[17.8px] pt-[19px] pb-[17.9px]">
      <div className="flex items-center gap-[14.7px]">
        <span className="flex size-[23.68px] shrink-0 items-center justify-center rounded-full bg-app-soft text-[11.84px] text-app-body">
          {index + 1}
        </span>
        <input
          value={doc.name}
          onChange={(e) => onRename(e.target.value)}
          placeholder="문서 이름"
          aria-label={`${index + 1}번 문서 이름`}
          className="min-w-0 flex-1 bg-transparent text-[16.28px] font-bold text-app-text outline-none placeholder:font-normal placeholder:text-app-faint"
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${doc.name || doc.fileName} 빼기`}
          className="flex size-6 shrink-0 items-center justify-center"
        >
          <Image unoptimized src="/icons/x-close.svg" alt="" width={10.38} height={10.38} />
        </button>
      </div>

      <div className="mt-[19.2px] flex min-h-[60.68px] items-center gap-[13.2px] rounded-[11.84px] bg-app-soft px-[13.4px] py-2">
        <span
          className={cn(
            "flex size-[35.52px] shrink-0 items-center justify-center rounded-[7.4px] text-[9.62px] font-bold",
            error ? "bg-app-danger-tile text-app-danger" : "bg-app-raised text-app-purple",
          )}
        >
          {doc.ext || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.8px] text-app-title">{doc.fileName}</p>
          <p className={cn("text-[11.84px]", error ? "text-app-danger" : "text-app-muted")}>
            {error
              ? doc.error
              : doc.status === "reading"
                ? `읽는 중이에요 · ${Math.round(doc.progress * 100)}%`
                : `레코드 ${doc.recordCount}건 · 필드 ${doc.fieldCount}개`}
          </p>
          {doc.status === "reading" && (
            <div className="mt-[3px] h-1 rounded-[2px] bg-app-track">
              <div
                className="h-full rounded-[2px] bg-app-btn transition-[width] dark:bg-app-check-ink"
                style={{ width: `${doc.progress * 100}%` }}
              />
            </div>
          )}
        </div>
        {doc.status === "reading" ? (
          <span className="flex shrink-0 items-center gap-[7px] text-xs leading-[1.4] text-app-muted">
            읽는 중
            <Image unoptimized src="/icons/spinner-reading.svg" alt="" width={18} height={18} className="animate-spin" />
          </span>
        ) : (
          <button type="button" onClick={onPickFile} className="shrink-0 text-[11.84px] text-app-accent">
            {error ? "다른 파일" : "바꾸기"}
          </button>
        )}
      </div>
    </li>
  );
}
