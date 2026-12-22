import { GuideChat } from "@/components/guide-chat";
import { Header } from "@/components/header";

// 로그인 체크는 src/proxy.ts 에서 처리
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <Header />
      <main className="flex-1">{children}</main>
      <GuideChat />
    </div>
  );
}
