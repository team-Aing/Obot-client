// PR 만들기 (명세서: POST /rags/{rag_id}/pull-requests → 202, GET /pull-requests/{pr_id} 로 진행 상태 폴링)
import { apiFetch } from "./client";

// 명세서 표에는 "create · upd…" 까지만 보인다. 봇 변경도 연결된 RAG 의 PR 로 보낸다 (bot_id 를 함께 보냄)
export type PrRequestType = "create" | "update";

interface PrJob {
  prId: string;
  status: string; // 표에 보이는 값: open. 진행 중 값은 명세서 확인 필요
  prNumber?: number;
  number?: number;
}

const POLL_MS = 1500;
const MAX_POLLS = 80; // 2분

function openedNumber(pr: PrJob) {
  if (pr.status === "failed") throw new Error("PR을 만들지 못했어요");
  const number = pr.prNumber ?? pr.number;
  const opened = pr.status === "open" || pr.status === "pr_open" || pr.status === "merged";
  return opened && number !== undefined ? number : null;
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
