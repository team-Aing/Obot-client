import Image from "next/image";
import { cn } from "cn";

// GitHub 프로필 사진. 사진이 없으면 이름 첫 글자
export function Avatar({
  name,
  url,
  className,
}: {
  name: string;
  url?: string;
  className?: string; // 크기와 글자 크기
}) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-set-avatar font-bold text-app-title", className)}>
      {url ? (
        <Image unoptimized src={url} alt="" width={96} height={96} className="size-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  );
}
