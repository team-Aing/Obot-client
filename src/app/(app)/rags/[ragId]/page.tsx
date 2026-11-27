import { notFound } from "next/navigation";
import { RagStatusBadge } from "@/components/rag-status-badge";
import { CodeBlock } from "@/components/ui/code-block";
import { getRag } from "@/lib/api/rag";

export default async function RagDetailPage({
  params,
}: PageProps<"/rags/[ragId]">) {
  const { ragId } = await params;
  const rag = await getRag(ragId);
  if (!rag) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{rag.name}</h1>
        <RagStatusBadge status={rag.status} />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">PR 대상</dt>
        <dd>{rag.repo}</dd>
        <dt className="text-muted-foreground">임베딩 모델</dt>
        <dd>{rag.embeddingModel}</dd>
        <dt className="text-muted-foreground">문서 수</dt>
        <dd>{rag.documentCount}</dd>
      </dl>
      <CodeBlock>{`OBOT_RAG_ID=${rag.id}`}</CodeBlock>
    </div>
  );
}
