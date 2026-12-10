import { slugFromFileName } from "../data-file";
import { mockRags } from "../mocks";
import type { DocumentStatus, EmbeddingKind, PullRequestSummary, Rag, RagDocument, RagStatus } from "../types";
import { ApiError, MOCK_SAMPLE, USE_MOCK, apiFetch, apiFetchOrNull } from "./client";
import { openPullRequest } from "./pull-request";
import { isBranchAvailable } from "./repo";

export interface NewRagDocument {
  name: string;
  fileName: string;
  recordCount: number;
}

/** 서버에 올리는 문서: 명세서는 파일을 multipart 로 받는다 */
export type UploadRagDocument = NewRagDocument & { file: File };

export interface CreateRagInput {
  name: string;
  embedding: EmbeddingKind;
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

// 명세서 응답 (camelCase 로 바꾼 뒤)
interface RawDocument {
  docId: string | null; // 업로드 실패한 파일은 null
  name?: string;
  slug?: string;
  filename?: string;
  records?: number;
  status?: DocumentStatus;
  changed?: boolean; // 교체됐지만 아직 PR 로 안 보냄
  error?: { code: string; message: string };
}

interface RawRagListItem {
  ragId: string;
  name: string;
  documentCount: number;
  embeddingMode: EmbeddingKind;
  repo: string;
  status: RagStatus;
  prNumber: number | null;
  updatedAt: string;
}

interface RawRagDetail {
  ragId: string;
  name: string;
  documents: RawDocument[];
  embeddingMode: EmbeddingKind;
  target?: { repo: string; baseBranch: string; headBranch: string; autoRouter: boolean };
  status?: RagStatus; // 상세 예시에는 없음: 백엔드 확인 필요
  prNumber?: number | null;
  pullRequests?: { number?: number }[];
  createdAt?: string;
}

function fromRawDocument(raw: RawDocument): RagDocument {
  if (!raw.docId) throw new ApiError(422, raw.error?.message ?? "파일을 올리지 못했어요", raw.error?.code);
  return {
    id: raw.docId,
    name: raw.name ?? raw.filename ?? "",
    slug: raw.slug ?? "",
    fileName: raw.filename ?? "",
    recordCount: raw.records ?? 0,
    status: raw.status,
    ...(raw.changed ? { replaced: true } : {}),
  };
}

function fromRawRagListItem(raw: RawRagListItem): Rag {
  return {
    id: raw.ragId,
    name: raw.name,
    repo: raw.repo,
    branch: "",
    embedding: raw.embeddingMode,
    documents: [],
    documentCount: raw.documentCount,
    status: raw.status,
    prNumber: raw.prNumber ?? 0,
    embedKeyMasked: "",
    createdAt: raw.updatedAt,
  };
}

export async function getRags(): Promise<Rag[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockRags : [];
  const { rags } = await apiFetch<{ rags: RawRagListItem[] }>("/rags");
  return rags.map(fromRawRagListItem);
}

/** 상세 + (OBot 임베딩이면) 키. 키는 obot 모드가 아니면 404 라 비워 둔다 */
export async function getRag(id: string): Promise<Rag | null> {
  if (USE_MOCK) return (MOCK_SAMPLE ? mockRags : []).find((r) => r.id === id) ?? null;
  const [raw, apiKey] = await Promise.all([
    apiFetchOrNull<RawRagDetail>(`/rags/${id}`),
    apiFetchOrNull<{ envName: string; key: string }>(`/rags/${id}/api-key`),
  ]);
  if (!raw) return null;
  const lastPr = raw.pullRequests?.at(-1)?.number;
  return {
    id: raw.ragId,
    name: raw.name,
    repo: raw.target?.repo ?? "",
    branch: raw.target?.baseBranch ?? "",
    embedding: raw.embeddingMode,
    documents: raw.documents.map(fromRawDocument),
    status: raw.status ?? "draft",
    prNumber: raw.prNumber ?? lastPr ?? 0,
    embedKeyMasked: apiKey ? maskKey(apiKey.key) : "",
    createdAt: raw.createdAt ?? "",
  };
}

// TODO(다음 PR): 명세서는 RAG 를 단계마다 저장한다 (POST /rags → 문서 → 이름 → PR 대상 → 요약 → PR).
// 위저드를 단계별 호출로 바꿀 때 createRag · issueEmbedKey · createBot 의 실제 API 부분을 바꾼다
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
      status: "pr_open",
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
    return await apiFetch<CreatedRag>("/rags", { method: "POST", json: input });
  } catch (e) {
    if (e instanceof ApiError && e.code === "BRANCH_EXISTS") throw new BranchExistsError(input.newBranch);
    throw e;
  }
}

/** RAG 만들기 4단계에서 미리 발급해 .env 에 넣을 OBot 임베딩 키 */
export async function issueEmbedKey(): Promise<{ key: string; masked: string }> {
  if (USE_MOCK) return randomKey();
  return apiFetch("/embed-keys", { method: "POST" });
}

// 아래 문서 변경은 OBot 인덱스에 바로 반영되고, 레포에는 sendRagChanges 로 PR 을 보내야 반영된다

export async function addRagDocument(ragId: string, input: UploadRagDocument): Promise<RagDocument> {
  if (USE_MOCK) return toDocument(input);
  const form = new FormData();
  form.append("files[]", input.file);
  form.append("names[]", input.name);
  const { documents } = await apiFetch<{ documents: RawDocument[] }>(`/rags/${ragId}/documents`, { method: "POST", form });
  return fromRawDocument(documents[0]);
}

export async function replaceRagDocument(
  ragId: string,
  docId: string,
  input: Omit<UploadRagDocument, "name">,
): Promise<Pick<RagDocument, "fileName" | "recordCount">> {
  if (USE_MOCK) return { fileName: input.fileName, recordCount: input.recordCount };
  const form = new FormData();
  form.append("file", input.file);
  const doc = await apiFetch<RawDocument>(`/rags/${ragId}/documents/${docId}`, { method: "PUT", form });
  return { fileName: input.fileName, recordCount: doc.records ?? input.recordCount };
}

/** 문서 이름만 바꾼다 (화면 표시용). slug · 챗봇 API 주소는 그대로 */
export async function renameRagDocument(ragId: string, docId: string, name: string): Promise<Pick<RagDocument, "name">> {
  if (USE_MOCK) return { name };
  const doc = await apiFetch<{ docId: string; name: string; slug: string }>(`/rags/${ragId}/documents/${docId}`, {
    method: "PATCH",
    json: { name },
  });
  return { name: doc.name };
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
  return openPullRequest(ragId, { type: "update" });
}

export async function reissueEmbedKey(ragId: string): Promise<{ key: string; masked: string }> {
  if (USE_MOCK) return randomKey();
  const { key } = await apiFetch<{ key: string }>(`/rags/${ragId}/api-key/rotate`, { method: "POST" });
  return { key, masked: maskKey(key) };
}

function randomKey() {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const key = `obk_live_${hex}`;
  return { key, masked: maskKey(key) };
}
