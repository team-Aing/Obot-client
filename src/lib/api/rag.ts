import { slugFromFileName } from "../data-file";
import { mockRags } from "../mocks";
import type { DocumentStatus, EmbeddingKind, PullRequestSummary, Rag, RagDocument, RagStatus } from "../types";
import { ApiError, MOCK_SAMPLE, USE_MOCK, apiFetch, apiFetchOrNull } from "./client";
import { BranchExistsError, openPullRequest, type PrProgress } from "./pull-request";
import { isBranchAvailable } from "./repo";

export interface NewRagDocument {
  name: string;
  fileName: string;
  recordCount: number;
}

/** 서버에 올리는 문서: 명세서는 파일을 multipart 로 받는다 */
export type UploadRagDocument = NewRagDocument & { file: File };

export { BranchExistsError };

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

/** 업로드 응답은 200 이어도 파일마다 실패할 수 있다 (status error) */
function fileError(raw: Pick<RawDocument, "error">) {
  return new ApiError(422, raw.error?.message ?? "파일을 올리지 못했어요", raw.error?.code);
}

function fromRawDocument(raw: RawDocument): RagDocument {
  if (!raw.docId) throw fileError(raw);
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

// 봇 만들기 위저드는 RAG 를 단계마다 저장한다 (명세서 RAG 만들기 ① ~ ④):
// 프롬프트 단계 startRag, 임베딩 단계 setRagEmbedding, 문서 단계 문서 올리기 → nameRag, 레포 단계 setRagTarget,
// 마지막 단계 getRagEmbedKey · createRagPr. 그만두면 cancelRag

// 내 임베딩 API 는 회사 · 모델을 화면에서 묻지 않고 사용자가 .env(EMBED_*)에 넣는다 (Figma 338:654).
// 서버는 provider · model 을 필수로 받아 기록만 하므로 "직접 설정"이라는 뜻의 값을 보낸다. obot 에 보내면 400 이다
const embeddingBody = (embedding: EmbeddingKind) =>
  embedding === "user" ? { embeddingMode: embedding, provider: "custom", model: "custom" } : { embeddingMode: embedding };

/** RAG 만들기 ①: 고른 임베딩 방식으로 draft 를 만든다 (obot 이면 서버가 OBot 키를 발급) */
export async function startRag(embedding: EmbeddingKind): Promise<{ ragId: string }> {
  if (USE_MOCK) return { ragId: `rag_${crypto.randomUUID().slice(0, 8)}` };
  const { ragId } = await apiFetch<{ ragId: string }>("/rags", { method: "POST", json: embeddingBody(embedding) });
  return { ragId };
}

/** draft 일 때만 바꿀 수 있다. 바꾸면 서버가 인덱스를 다시 만든다 */
export async function setRagEmbedding(ragId: string, embedding: EmbeddingKind): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch(`/rags/${ragId}/embedding`, { method: "PUT", json: embeddingBody(embedding) });
}

/** RAG 만들기 ②: 데이터 이름. 이름이 겹치면 서버가 번호를 붙인다(-2): 저장된 이름을 돌려준다 */
export async function nameRag(ragId: string, name: string): Promise<string> {
  if (USE_MOCK) return name;
  const saved = await apiFetch<{ name: string }>(`/rags/${ragId}`, { method: "PATCH", json: { name } });
  return saved.name;
}

export interface RagTarget {
  repo: string;
  baseBranch: string; // PR 을 받을 브랜치
  headBranch: string; // OBot 이 만들 브랜치
  autoRouter: boolean; // app/main.py 에 라우터 두 줄 넣기
}

/** RAG 만들기 ③: PR 대상. 쓰기 권한이 없는 레포면 403 */
export async function setRagTarget(ragId: string, target: RagTarget): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch(`/rags/${ragId}/target`, { method: "PUT", json: target });
}

/** OBot 임베딩 키 (.env 에 넣을 값). obot 모드가 아니면 null */
export async function getRagEmbedKey(ragId: string): Promise<{ key: string; masked: string } | null> {
  if (USE_MOCK) return randomKey();
  const apiKey = await apiFetchOrNull<{ envName: string; key: string }>(`/rags/${ragId}/api-key`);
  return apiKey && { key: apiKey.key, masked: maskKey(apiKey.key) };
}

/** OBot LLM 키 (OBOT_LLM_KEY). 아직 발급하지 않았으면 null */
export async function getRagLlmKey(ragId: string): Promise<{ key: string; masked: string } | null> {
  if (USE_MOCK) return null;
  const apiKey = await apiFetchOrNull<{ key: string }>(`/rags/${ragId}/api-key?kind=llm`);
  return apiKey && { key: apiKey.key, masked: maskKey(apiKey.key) };
}

/** OBot LLM 키 발급. 이미 있으면 서버가 그 키를 돌려준다 */
export async function issueRagLlmKey(ragId: string): Promise<{ key: string; masked: string }> {
  if (USE_MOCK) return randomKey("obk_llm_");
  const { key } = await apiFetch<{ key: string }>(`/rags/${ragId}/llm-key`, { method: "POST" });
  return { key, masked: maskKey(key) };
}

/**
 * RAG 만들기 ④: PR 을 연다 (같은 RAG 에 저장한 봇도 함께 들어간다).
 * 브랜치 이름을 바꿔 다시 할 때도 head_branch 를 함께 보낸다
 */
export async function createRagPr(
  ragId: string,
  target: RagTarget,
  onProgress?: PrProgress,
  confirmPublic = false,
): Promise<PullRequestSummary> {
  if (USE_MOCK) {
    if (!(await isBranchAvailable(target.repo, target.headBranch))) throw new BranchExistsError(target.headBranch);
    for (let done = 1; done <= 4; done++) {
      await new Promise((r) => setTimeout(r, 600));
      onProgress?.(done, 4);
    }
    const files: PullRequestSummary["files"] = [
      { path: "obot_rag/", tag: "고정 템플릿" },
      { path: "obot_rag/data/config.json", tag: "자동 생성" },
      { path: "obot_rag/data/prompt.md", tag: "자동 생성" },
      { path: ".env.example", tag: "키 이름만" },
    ];
    if (target.autoRouter) files.push({ path: "app/main.py", tag: "라우터 2줄" });
    const number = 12;
    return {
      number,
      title: "obot: RAG 챗봇 세팅 추가",
      url: `https://github.com/${target.repo}/pull/${number}`,
      head: target.headBranch,
      base: target.baseBranch,
      files,
      additions: 412,
      deletions: 0,
      mergeable: true,
    };
  }
  const pr = await openPullRequest(
    ragId,
    { type: "create", headBranch: target.headBranch, ...(confirmPublic ? { confirmPublic } : {}) },
    onProgress,
  );
  return {
    number: pr.prNumber,
    url: pr.url ?? `https://github.com/${target.repo}/pull/${pr.prNumber}`,
    head: pr.branch ?? target.headBranch,
    base: target.baseBranch,
    files: pr.files,
    mergeable: pr.mergeable,
  };
}

/** 만들기를 그만둘 때: draft · 올린 문서 · 발급한 키를 지운다 (draft 가 아니면 409) */
export async function cancelRag(ragId: string): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch(`/rags/${ragId}`, { method: "DELETE" });
}

/** 데이터 삭제. 레포에 보낸 데이터도 지운다 (봇이 남아 있으면 409) */
export async function deleteRag(ragId: string): Promise<void> {
  if (USE_MOCK) return;
  await apiFetch(`/rags/${ragId}?shipped=true`, { method: "DELETE" });
}

// 아래 문서 변경은 OBot 인덱스에 바로 반영되고, 레포에는 sendRagChanges 로 PR 을 보내야 반영된다

export async function addRagDocument(ragId: string, input: UploadRagDocument): Promise<RagDocument> {
  if (USE_MOCK) return toDocument(input);
  const form = new FormData();
  // 명세서 글에는 files[] · names[] 지만 백엔드 코드는 files · names 로 받는다 (files[] 는 422)
  form.append("files", input.file);
  form.append("names", input.name);
  const { documents } = await apiFetch<{ documents: RawDocument[] }>(`/rags/${ragId}/documents`, { method: "POST", form });
  const [doc] = documents;
  if (doc.status === "error" && doc.docId) {
    // 내용을 못 읽은 문서가 서버에 남아 있으면 PR 을 만들 수 없다: 지우고 실패로 알린다
    await deleteRagDocument(ragId, doc.docId).catch(() => {});
    throw fileError(doc);
  }
  return fromRawDocument(doc);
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
  if (doc.status === "error") throw fileError(doc);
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

export async function sendRagChanges(ragId: string, confirmPublic = false): Promise<{ prNumber: number }> {
  if (USE_MOCK) {
    const rag = MOCK_SAMPLE ? mockRags.find((r) => r.id === ragId) : undefined;
    return { prNumber: (rag?.prNumber ?? 0) + 1 };
  }
  const { prNumber } = await openPullRequest(ragId, { type: "update", ...(confirmPublic ? { confirmPublic } : {}) });
  return { prNumber };
}

export async function reissueEmbedKey(ragId: string): Promise<{ key: string; masked: string }> {
  if (USE_MOCK) return randomKey();
  const { key } = await apiFetch<{ key: string }>(`/rags/${ragId}/api-key/rotate`, { method: "POST" });
  return { key, masked: maskKey(key) };
}

export async function reissueLlmKey(ragId: string): Promise<{ key: string; masked: string }> {
  if (USE_MOCK) return randomKey("obk_llm_");
  const { key } = await apiFetch<{ key: string }>(`/rags/${ragId}/api-key/rotate?kind=llm`, { method: "POST" });
  return { key, masked: maskKey(key) };
}

function randomKey(prefix = "obk_live_") {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const key = `${prefix}${hex}`;
  return { key, masked: maskKey(key) };
}
