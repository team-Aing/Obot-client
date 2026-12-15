import { cn } from "cn";

// Figma "File/…": 확장자 칸 + 파일 이름 + 레코드 정보 (+ 오른쪽 동작)
export function FileCard({
  fileName,
  meta,
  action,
  className,
}: {
  fileName: string;
  meta: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const ext = fileName.split(".").pop()?.toUpperCase() ?? "";
  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 rounded-[12px] bg-app-icon-bg py-3 pr-4 pl-3",
        className,
      )}
    >
      <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[8px] bg-app-raised text-[10px] leading-[1.4] font-bold text-app-purple">
        {ext}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px] leading-[1.4]">
        <span className="truncate text-[15px] text-app-title">{fileName}</span>
        <span className="text-xs text-app-muted">{meta}</span>
      </span>
      {action}
    </div>
  );
}
