import type { Metadata } from "next";
import { connection } from "next/server";
import { getAdminFailures } from "@/lib/api/admin";
import { AdminFailures } from "../_components/admin-failures";

export const metadata: Metadata = { title: "실패 기록" };

export default async function Page() {
  await connection(); // 요청마다 새로 받는다
  return <AdminFailures initial={await getAdminFailures({ filter: "all" })} />;
}
