// PR 만들기 (명세서: POST /rags/{rag_id}/pull-requests → 202, GET /pull-requests/{pr_id} 로 진행 상태 폴링)
import { apiFetch } from "./client";

// create = RAG 만들기 · update = 변경사항 · bot = 봇 PR (bot_id 를 함께 보냄)
export type PrRequestType = "create" | "update" | "bot";

// 명세서 PR 상태: creating · open · merged · closed · failed
interface PrJob {
  prId: string;
  status: "creating" | "open" | "merged" | "closed" | "failed";
  number?: number | null;
  error?: { code: string; message: string } | null;
}

const POLL_MS = 1500;
const MAX_POLLS = 80; // 2분

function openedNumber(pr: PrJob) {
  if (pr.status === "failed" || pr.status === "closed") throw new Error(pr.error?.message ?? "PR을 만들지 못했어요");
  return pr.status !== "creating" && pr.number ? pr.number : null;
}

export async function openPullRequest(
  ragId: string,
  body: { type: PrRequestType; botId?: string },
): Promise<{ prNumber: number }> {
  const job = await apiFetch<PrJob>(`/rags/${ragId}/pull-requests`, { method: "POST", json: body });
  let number = openedNumber(job);
  for (let i = 0; number === null && i < MAX_POLLS; i++) {
    await new Promise((r) => setTimeout(r, POLL_MS));
    number = openedNumber(await apiFetch<PrJob>(`/pull-requests/${job.prId}`));
  }
  if (number === null) throw new Error("PR이 열리지 않았어요");
  return { prNumber: number };
}
