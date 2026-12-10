import { cn } from "cn";

// 요청이 실패했을 때 버튼 근처에 띄우는 빨간 안내 한 줄 (화면 읽기 프로그램이 바로 읽는다)
export function ErrorText({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn("text-[13px] leading-[1.4] text-app-danger", className)}>
      {children}
    </p>
  );
}
