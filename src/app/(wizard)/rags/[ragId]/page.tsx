import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRag } from "@/lib/api/rag";
import { RagDetail } from "./_components/rag-detail";

export const metadata: Metadata = { title: "RAG 상세" };

// Figma "상세" (헤더 없는 화면)
export default async function RagDetailPage({ params }: PageProps<"/rags/[ragId]">) {
  const { ragId } = await params;
  const rag = await getRag(ragId);
  if (!rag) notFound();

  return <RagDetail rag={rag} />;
}
