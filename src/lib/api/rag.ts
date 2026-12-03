import { slugFromFileName } from "../data-file";
import { mockRags } from "../mocks";
import type { EmbeddingKind, EmbeddingProvider, PullRequestSummary, Rag, RagDocument } from "../types";
import { ApiError, MOCK_SAMPLE, USE_MOCK, apiFetch } from "./client";
import { isBranchAvailable } from "./repo";

export interface NewRagDocument {
  name: string;
  fileName: string;
  recordCount: number;
}

export interface CreateRagInput {
  name: string;
  embedding: EmbeddingKind;
  provider?: EmbeddingProvider; // embedding 이 custom 일 때
  model?: string;
  documents: NewRagDocument[];
  repo: string;
  baseBranch: string; // PR 을 받을 브랜치
  newBranch: string; // OBot 이 만들 브랜치
  autoRouter: boolean; // app/main.py 에 라우터 두 줄 넣기
}

export interface CreatedRag {
  rag: Rag;
  pr: PullRequestSummary;
}

/** OBot 이 만들 브랜치가 레포에 이미 있을 때 */
export class BranchExistsError extends Error {
  constructor(public branch: string) {
    super(`${branch} 브랜치가 이미 있어요`);
    this.name = "BranchExistsError";
  }
}

function toDocument(input: NewRagDocument): RagDocument {
  return {
    id: `doc_${crypto.randomUUID().slice(0, 8)}`,
    name: input.name,
    slug: slugFromFileName(input.fileName),
    fileName: input.fileName,
    recordCount: input.recordCount,
  };
}

function maskKey(key: string) {
  return `${key.slice(0, 13)}••••••••${key.slice(-4)}`;
}

export async function getRags(): Promise<Rag[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockRags : [];
  return apiFetch<Rag[]>("/rags");
}

export async function getRag(id: string): Promise<Rag | null> {
  if (USE_MOCK) return (MOCK_SAMPLE ? mockRags : []).find((r) => r.id === id) ?? null;
  return apiFetch<Rag>(`/rags/${id}`);
}

export async function createRag(input: CreateRagInput): Promise<CreatedRag> {
  if (USE_MOCK) {
    if (!(await isBranchAvailable(input.repo, input.newBranch))) {
      throw new BranchExistsError(input.newBranch);
    }
    const prNumber = 12;
    const rag: Rag = {
      id: `rag_${Date.now()}`,
      name: input.name,
      repo: input.repo,
      branch: input.baseBranch,
      embedding: input.embedding,
      documents: input.documents.map(toDocument),
      status: "open",
      prNumber,
      embedKeyMasked: maskKey("obk_live_8f2c00000000a91f"),
      createdAt: new Date().toISOString(),
    };
    const files: PullRequestSummary["files"] = [
      { path: "obot_rag/", tag: "고정 템플릿" },
      { path: "obot_rag/data/config.json", tag: "자동 생성" },
      { path: "obot_rag/data/prompt.md", tag: "자동 생성" },
      { path: ".env.example", tag: "키 이름만" },
    ];
    if (input.autoRouter) files.push({ path: "app/main.py", tag: "라우터 2줄" });
    return {
      rag,
      pr: {
        number: prNumber,
        title: "obot: RAG 챗봇 세팅 추가",
        url: `https://github.com/${input.repo}/pull/${prNumber}`,
        head: input.newBranch,
        base: input.baseBranch,
        files,
        additions: 412,
        deletions: 0,
        mergeable: true,
      },
    };
  }
  try {
    return await apiFetch<CreatedRag>("/rags", { method: "POST", body: JSON.stringify(input) });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) throw new BranchExistsError(input.newBranch);
    throw e;
  }
}

/** RAG 만들기 4단계에서 미리 발급해 .env 에 넣을 OBot 임베딩 키 */
export async function issueEmbedKey(): Promise<{ key: string; masked: string }> {
  if (USE_MOCK) return randomKey();
  return apiFetch("/embed-keys", { method: "POST" });
}

// 아래 문서 변경은 OBot 인덱스에 바로 반영되고, 레포에는 sendRagChanges 로 PR 을 보내야 반영된다

export async function addRagDocument(ragId: string, input: NewRagDocument): Promise<RagDocument> {
  if (USE_MOCK) return toDocument(input);
  return apiFetch<RagDocument>(`/rags/${ragId}/documents`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function replaceRagDocument(
  ragId: string,
  docId: string,
  input: Omit<NewRagDocument, "name">,
): Promise<Pick<RagDocument, "fileName" | "recordCount">> {
  if (USE_MOCK) return { fileName: input.fileName, recordCount: input.recordCount };
  return apiFetch(`/rags/${ragId}/documents/${docId}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function deleteRagDocument(ragId: string, docId: string): Promise<void> {
  if (USE_MOCK) return;
  return apiFetch(`/rags/${ragId}/documents/${docId}`, { method: "DELETE" });
}

export async function sendRagChanges(ragId: string): Promise<{ prNumber: number }> {
  if (USE_MOCK) {
    const rag = MOCK_SAMPLE ? mockRags.find((r) => r.id === ragId) : undefined;
    return { prNumber: (rag?.prNumber ?? 0) + 1 };
  }
  return apiFetch(`/rags/${ragId}/pulls`, { method: "POST" });
}

export async function reissueEmbedKey(ragId: string): Promise<{ key: string; masked: string }> {
  if (USE_MOCK) return randomKey();
  return apiFetch(`/rags/${ragId}/embed-key`, { method: "POST" });
}

function randomKey() {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const key = `obk_live_${hex}`;
  return { key, masked: maskKey(key) };
}
