import type { Metadata } from "next";
import { connection } from "next/server";
import { getAdminKeys } from "@/lib/api/admin";
import { AdminKeys } from "../_components/admin-keys";

export const metadata: Metadata = { title: "키 관리" };

export default async function Page() {
  await connection(); // 요청마다 새로 받는다
  return <AdminKeys initial={await getAdminKeys({ filter: "all" })} />;
}
