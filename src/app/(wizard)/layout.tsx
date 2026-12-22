import { GuideChat } from "@/components/guide-chat";

// 헤더 없는 화면(봇 만들기 · 봇 수정 · RAG 상세)에도 오른쪽 아래 도우미를 띄운다
export default function WizardGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <GuideChat />
    </>
  );
}
