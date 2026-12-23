import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMe } from "@/lib/api/user";
import { AdminHeader } from "./_components/admin-header";
import { AdminNav } from "./_components/admin-nav";

// Figma "관리자" 헤더 + 메뉴(시안 obot-admin-mockup-v2) + 권한 체크
// 로그인한 사용자를 서버에서 받으므로 Suspense 안에서 그린다 (cacheComponents: 밖에 두면 API 연결 시 빌드가 실패한다)
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-dvh flex-1 bg-admin-bg" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await getMe();
  if (user.role !== "admin") notFound();

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-admin-bg leading-[1.2]">
      <AdminHeader user={user} />
      <AdminNav />
      <main className="flex-1">{children}</main>
    </div>
  );
}
