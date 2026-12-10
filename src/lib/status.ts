import type { Bot, Rag } from "./types";

// 봇 · RAG 상태 배지: 상태값은 API 명세서를 따른다. 색은 화면마다 클래스로 바꾼다
export type StatusTone = "amber" | "purple" | "green" | "red" | "gray";
export interface StatusBadge {
  label: string;
  tone: StatusTone;
}

/** 새 봇 · 수정됨: 아직 레포에 안 보내서 PR 로 보낼 수 있다 */
export function isBotPending(bot: Pick<Bot, "status">) {
  return bot.status === "draft" || bot.status === "modified";
}

export function botStatusBadge(bot: Pick<Bot, "status" | "prNumber">): StatusBadge {
  switch (bot.status) {
    case "draft":
      return { label: "새 봇 · PR 대기", tone: "amber" };
    case "modified":
      return { label: "수정됨 · PR 대기", tone: "amber" };
    case "pr_open":
      return { label: `PR #${bot.prNumber} 열림`, tone: "purple" };
    case "merged":
      return { label: "반영됨", tone: "green" };
  }
}

export function ragStatusBadge(rag: Pick<Rag, "status" | "prNumber">): StatusBadge {
  switch (rag.status) {
    case "draft":
      return { label: "PR 만들기 전", tone: "gray" };
    case "pr_open":
      return { label: `PR #${rag.prNumber} 열림`, tone: "purple" };
    case "changes_pending":
      return { label: "변경 PR 대기", tone: "amber" };
    case "merged":
      return { label: "머지됨", tone: "green" };
    case "failed":
      return { label: "PR 실패", tone: "red" };
  }
}
