// PR 만들기 (명세서: POST /rags/{rag_id}/pull-requests → 202, GET /pull-requests/{pr_id} 로 진행 상태 폴링)
import type { PrFileTag } from "../types";
import { ApiError, apiFetch } from "./client";

// create = RAG 만들기 · update = 변경사항 · bot = 봇 PR (bot_id 를 함께 보냄)
export type PrRequestType = "create" | "update" | "bot";

/** OBot 이 만들 브랜치가 레포에 이미 있을 때 */
export class BranchExistsError extends Error {
  constructor(public branch: string) {
    super(`${branch} 브랜치가 이미 있어요`);
    this.name = "BranchExistsError";
  }
}

// 명세서 PR 상태: creating · open · merged · closed · failed
interface PrJob {
  prId: string;
  status: "creating" | "open" | "merged" | "closed" | "failed";
  number?: number | null;
  url?: string;
  branch?: string;
  // 문서 정리 → 검색 인덱스 만들기 → 브랜치 커밋 → PR 열기. done = 끝난 단계 수
  progress?: { step: string; done: number; total: number } | null;
  files?: { path: string; kind: string }[];
  mergeable?: boolean;
  error?: { code: string; message: string } | null;
}

export interface OpenedPullRequest {
  prNumber: number;
  url?: string;
  branch?: string;
  files: { path: string; tag: PrFileTag }[];
  mergeable: boolean;
}

/** 진행 단계: done 은 끝난 단계 수 (0 ~ total) */
export type PrProgress = (done: number, total: number) => void;

const POLL_MS = 1500;
const MAX_POLLS = 800; // 20분: 문서가 크면 서버가 몇 분 동안 만든다 (명세서 F-07: 정해진 제한 시간 없음)

// 백엔드가 붙이는 파일 종류 (Obot-Server app/pipeline/files.py)
const FILE_TAG: Record<string, PrFileTag> = {
  template: "고정 템플릿",
  generated: "자동 생성",
  env_names: "키 이름만",
  router: "라우터 2줄",
  bot: "자동 생성", // 봇 프롬프트 파일
  dependency: "패키지 추가", // pyproject.toml · requirements.txt
};

function opened(pr: PrJob): OpenedPullRequest | null {
  if (pr.status === "failed" || pr.status === "closed") throw new Error(pr.error?.message ?? "PR을 만들지 못했어요");
  if (pr.status === "creating" || !pr.number) return null;
  return {
    prNumber: pr.number,
    url: pr.url,
    branch: pr.branch,
    files: (pr.files ?? []).map((f) => ({ path: f.path, tag: FILE_TAG[f.kind] ?? "자동 생성" })),
    mergeable: pr.mergeable ?? false,
  };
}

export async function openPullRequest(
  ragId: string,
  body: { type: PrRequestType; botId?: string; headBranch?: string; confirmPublic?: boolean },
  onProgress?: PrProgress,
): Promise<OpenedPullRequest> {
  let job: PrJob;
  try {
    job = await apiFetch<PrJob>(`/rags/${ragId}/pull-requests`, { method: "POST", json: body });
  } catch (e) {
    // 409 는 진행 중 PR · 브랜치 있음 등 여러 경우다: code 가 BRANCH_EXISTS 일 때만 브랜치 이름 문제
    if (e instanceof ApiError && e.code === "BRANCH_EXISTS") throw new BranchExistsError(body.headBranch ?? "");
    throw e;
  }
  let result = opened(job);
  for (let i = 0; result === null && i < MAX_POLLS; i++) {
    await new Promise((r) => setTimeout(r, POLL_MS));
    const pr = await apiFetch<PrJob>(`/pull-requests/${job.prId}`);
    if (pr.progress) onProgress?.(pr.progress.done, pr.progress.total);
    result = opened(pr);
  }
  if (result === null) throw new Error("PR이 열리지 않았어요");
  return result;
}
