import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getSuspensionMessage } from "@/lib/api/user";
import { SuspendedView } from "./_components/suspended-view";

export const metadata: Metadata = { title: "계정 정지" };

// API 가 403 ACCOUNT_SUSPENDED 를 주면 client.ts 가 여기로 보낸다. 문구는 주소로 받지 않고 서버에 직접 묻는다
export default function SuspendedPage() {
  return (
    <Suspense fallback={<div className="flex-1 bg-canvas" />}>
      <Suspended />
    </Suspense>
  );
}

async function Suspended() {
  await connection();
  const message = await getSuspensionMessage();
  if (message === null) redirect("/"); // 정지가 풀렸거나 정지된 적이 없다
  return <SuspendedView message={message} />;
}
