import type { EmbeddingKind, BotTone } from "@/lib/types";

// 봇 만들기 단계 간 공유하는 입력값
// 순서: 봇 입력 → 프롬프트 다듬기 → 문서 업로드 → 임베딩 → 레포 선택 → PR 생성
// 데이터(RAG)는 따로 먼저 만들지 않고, 봇을 만들면서 그 봇이 쓸 문서를 넣는다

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

export interface BotDraft {
  // 1 · 2단계: 봇
  name: string;
  role: string;
  tone: BotTone;
  language: string;
  prompt: string; // 2단계에서 AI가 다듬은 시스템 프롬프트
  // 3단계부터: 이 봇이 답할 때 쓸 데이터
  ragName: string;
  documents: DraftDocument[];
  embedding: EmbeddingKind;
  repo: string;
  baseBranch: string;
  newBranch: string;
  newBranchEdited: boolean; // 직접 고쳤으면 봇 이름이 바뀌어도 그대로 둔다
  autoRouter: boolean;
}

export const INITIAL_BOT_DRAFT: BotDraft = {
  name: "",
  role: "",
  tone: "friendly",
  language: "한국어",
  prompt: "",
  ragName: "",
  documents: [],
  embedding: "obot",
  repo: "",
  baseBranch: "main",
  newBranch: "",
  newBranchEdited: false,
  autoRouter: true,
};

// 저장해 둔 입력값을 되살릴 때: 새로고침하면 읽던 파일은 사라지니, 읽는 중이던 문서는 다시 고르게 한다
export function restoreBotDraft(saved: BotDraft): BotDraft {
  if (!saved.documents.some((d) => d.status === "reading")) return saved;
  return {
    ...saved,
    documents: saved.documents.map((d) =>
      d.status === "reading"
        ? { ...d, status: "error", progress: 0, error: "새로고침해서 읽기가 멈췄어요. 파일을 다시 골라 주세요." }
        : d,
    ),
  };
}

// 내 임베딩 API: API 종류는 묻지 않고 .env 의 공통 키 하나에 넣는다 (Figma 338:654)
export const CUSTOM_EMBED_KEY = "EMBEDDING_API_KEY";
export const CUSTOM_EMBED_LABEL = "내 임베딩 API";

export function embeddingSummary(draft: Pick<BotDraft, "embedding">) {
  if (draft.embedding === "obot") return "OBot 임베딩 · 무료";
  return `${CUSTOM_EMBED_LABEL} · 유료`;
}
