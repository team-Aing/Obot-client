import type { Metadata } from "next";
import { getAdminStats } from "@/lib/api/admin";
import { AdminDashboard } from "./_components/admin-dashboard";

export const metadata: Metadata = { title: "서비스 현황" };

// Figma "관리자" (현황 있음 · 아직 현황이 없어요)
export default async function AdminPage() {
  const stats = await getAdminStats("all");
  return <AdminDashboard initialStats={stats} />;
}
