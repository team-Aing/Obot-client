import type { EmbeddingKind } from "@/lib/types";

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
  name: string;
  documents: DraftDocument[];
  repo: string;
  baseBranch: string;
  newBranch: string;
  newBranchEdited: boolean; // 직접 고쳤으면 RAG 이름이 바뀌어도 그대로 둔다
  autoRouter: boolean;
}

// 내 임베딩 API: API 종류는 묻지 않고 .env 의 공통 키 하나에 넣는다 (Figma 338:654)
export const CUSTOM_EMBED_KEY = "EMBEDDING_API_KEY";
export const CUSTOM_EMBED_LABEL = "내 임베딩 API";

export function embeddingSummary(draft: RagDraft) {
  if (draft.embedding === "obot") return "OBot 임베딩 · 무료";
  return `${CUSTOM_EMBED_LABEL} · 유료`;
}
