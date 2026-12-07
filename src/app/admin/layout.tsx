import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { getMe } from "@/lib/api/user";

// 관리자 헤더 + 권한 체크
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getMe();
  if (user.role !== "admin") notFound();

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          <Link href="/admin" aria-label="OBot 관리자 홈">
            <Logo />
          </Link>
          <Badge variant="admin">관리자</Badge>
          <Link href="/rags" className="ml-auto text-sm text-muted-foreground">
            서비스로 돌아가기
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>
    </>
  );
}
