import type { Metadata } from "next";
import { connection } from "next/server";
import { getAdminUsers } from "@/lib/api/admin";
import { AdminUsers } from "../_components/admin-users";

export const metadata: Metadata = { title: "사용자 관리" };

export default async function Page() {
  await connection(); // 요청마다 새로 받는다
  const [users, suspended] = await Promise.all([getAdminUsers({ filter: "all" }), getAdminUsers({ filter: "suspended" })]);
  return <AdminUsers initial={users} suspendedCount={suspended.total} />;
}
