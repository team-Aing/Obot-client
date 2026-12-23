import type { Metadata } from "next";
import { connection } from "next/server";
import { getAdminContents } from "@/lib/api/admin";
import { AdminContents } from "../_components/admin-contents";

export const metadata: Metadata = { title: "봇 · 데이터 관리" };

export default async function Page() {
  await connection(); // 요청마다 새로 받는다
  return <AdminContents initial={await getAdminContents({ filter: "all" })} />;
}
