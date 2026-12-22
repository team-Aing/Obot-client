import type { EmbeddingKind, BotTone } from "@/lib/types";

// 봇 만들기 단계 간 공유하는 입력값
// 순서: 봇 입력 → 프롬프트 다듬기 → 임베딩 → 문서 업로드 → 레포 선택 → PR 생성
// 데이터(RAG)는 따로 먼저 만들지 않고, 봇을 만들면서 그 봇이 쓸 문서를 넣는다
// 서버에는 단계마다 저장한다: 프롬프트 단계에서 RAG 를 만들고, 문서 단계에서 문서를 올린다 (lib/api/rag.ts startRag ~ createRagPr)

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
  serverId?: string; // 서버에 올린 문서 id (doc_id)
  savedName?: string; // 서버에 저장된 문서 이름: 다르면 다음 단계로 갈 때 고친다
}

export interface BotDraft {
  // 1 · 2단계: 봇
  name: string;
  role: string;
  tone: BotTone;
  language: string;
  prompt: string; // 2단계에서 AI가 다듬은 시스템 프롬프트
  promptName?: string; // 프롬프트를 만들 때 쓴 봇 이름: 이름을 고치면 프롬프트에 남은 옛 이름을 알려 준다
  // 3단계부터: 이 봇이 답할 때 쓸 데이터
  ragName: string;
  documents: DraftDocument[];
  embedding: EmbeddingKind;
  repo: string;
  baseBranch: string;
  newBranch: string;
  newBranchEdited: boolean; // 직접 고쳤으면 봇 이름이 바뀌어도 그대로 둔다
  autoRouter: boolean;
  repoPrivate?: boolean; // false 면 공개 레포: PR 전에 "문서가 공개돼요" 확인을 받는다
  confirmedPublic?: boolean; // 위 확인을 받았다 (레포를 바꾸면 다시 받는다)
  // 서버에 저장한 값
  ragId: string; // 프롬프트 단계에서 만든다
  savedRagName: string;
  savedEmbedding?: EmbeddingKind;
  savedBotId?: string; // PR 만 실패했을 때 다시 하면 이 봇을 고친다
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
  ragId: "",
  savedRagName: "",
};

// 저장해 둔 입력값을 되살릴 때: 새로고침하면 파일은 사라진다.
// 읽는 중이었거나 아직 서버에 올리지 못한 문서는 다시 고르게 한다
export function restoreBotDraft(saved: BotDraft): BotDraft {
  const lost = (d: DraftDocument) => d.status === "reading" || (d.status === "ready" && !d.serverId);
  if (!saved.documents.some(lost)) return saved;
  return {
    ...saved,
    documents: saved.documents.map((d) =>
      lost(d) ? { ...d, status: "error", progress: 0, error: "새로고침해서 읽기가 멈췄어요. 파일을 다시 골라 주세요." } : d,
    ),
  };
}

// 내 임베딩 API: API 종류는 묻지 않고 (Figma 338:654) 사용자가 .env 에 직접 넣는다. 이름은 챗봇 코드가 읽는 그대로여야 한다
export const CUSTOM_EMBED_KEYS = [
  { name: "EMBED_BASE_URL", hint: "API 주소 · 예: https://api.openai.com/v1" },
  { name: "EMBED_API_KEY", hint: "내 임베딩 API 키" },
  { name: "EMBED_MODEL", hint: "모델 이름 · 예: text-embedding-3-small" },
];
export const CUSTOM_EMBED_LABEL = "내 임베딩 API";

export function embeddingSummary(draft: Pick<BotDraft, "embedding">) {
  if (draft.embedding === "obot") return "OBot 임베딩 · 무료";
  return `${CUSTOM_EMBED_LABEL} · 유료`;
}
