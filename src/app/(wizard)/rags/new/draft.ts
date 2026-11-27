// RAG 만들기 단계 간 공유하는 입력값
export interface RagDraft {
  name: string;
  documents: string[];
  embeddingModel: string;
  repo: string;
}
