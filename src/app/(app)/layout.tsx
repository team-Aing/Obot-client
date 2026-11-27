import { Suspense } from "react";
import { Header } from "@/components/header";
import { getMe } from "@/lib/api/user";

// 로그인 체크는 src/proxy.ts 에서 1차로 처리
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getMe();

  return (
    <>
      {/* Header 는 usePathname 을 쓰므로 Suspense 필요 (cacheComponents) */}
      <Suspense fallback={<div className="h-14 border-b" />}>
        <Header user={user} />
      </Suspense>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>
    </>
  );
}
