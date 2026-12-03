import type { EmbeddingKind, EmbeddingProvider } from "@/lib/types";

// RAG 만들기 단계 간 공유하는 입력값

export interface DraftDocument {
  id: string;
  name: string; // 문서 이름 (예: 상품 목록)
  fileName: string;
  ext: string;
  recordCount: number;
  fieldCount: number;
  status: "reading" | "ready" | "error";
  progress: number; // 0~1
  error?: string;
}

export interface RagDraft {
  embedding: EmbeddingKind;
  provider: EmbeddingProvider;
  model: string;
  name: string;
  documents: DraftDocument[];
  repo: string;
  baseBranch: string;
  newBranch: string;
  newBranchEdited: boolean; // 직접 고쳤으면 RAG 이름이 바뀌어도 그대로 둔다
  autoRouter: boolean;
}

export const PROVIDERS: Record<
  EmbeddingProvider,
  { label: string; models: string[]; envKey: string }
> = {
  voyage: { label: "Voyage AI", models: ["voyage-3", "voyage-3-lite", "voyage-3-large"], envKey: "VOYAGE_API_KEY" },
  openai: {
    label: "OpenAI",
    models: ["text-embedding-3-small", "text-embedding-3-large"],
    envKey: "OPENAI_API_KEY",
  },
  custom: { label: "직접 입력 (OpenAI 호환)", models: [], envKey: "EMBEDDING_API_KEY" },
};

export function embeddingSummary(draft: RagDraft) {
  if (draft.embedding === "obot") return "Obot 임베딩 · 무료";
  return `${PROVIDERS[draft.provider].label} · ${draft.model || "모델 미정"}`;
}
