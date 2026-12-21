import type { Metadata } from "next";
import { connection } from "next/server";
import { getAdminStats, getClaudeUsage } from "@/lib/api/admin";
import { AdminDashboard } from "./_components/admin-dashboard";

export const metadata: Metadata = { title: "서비스 현황" };

// Figma "관리자" (현황 있음 · 아직 현황이 없어요)
// 오늘 날짜 · 사용량은 요청마다 새로 계산한다 (cacheComponents: new Date() 전에 connection() 이 필요, 레이아웃의 Suspense 안)
export default async function AdminPage() {
  await connection();
  const [stats, usage] = await Promise.all([getAdminStats("all"), getClaudeUsage("all").catch(() => null)]);
  const today = new Date().toISOString().slice(0, 10); // 사용량 날짜는 UTC 기준
  return <AdminDashboard initialStats={stats} initialUsage={usage} today={today} />;
}
