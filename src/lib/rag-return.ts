import { useSyncExternalStore } from "react";

// PR 완료 화면의 "넣은 문서 보기"로 연 RAG. 그 상세 화면의 왼쪽 위 버튼이 완료 화면으로 되돌린다.
// 메모리에만 둔다: 새로고침하면 완료 화면도 사라지므로 그때는 평소처럼 "나의 RAG"로 간다
let openedRagId: string | null = null;
const listeners = new Set<() => void>();

export function setOpenedFromDone(ragId: string | null) {
  openedRagId = ragId;
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** 이 RAG 를 PR 완료 화면에서 열었는지 */
export function useOpenedFromDone(ragId: string) {
  return useSyncExternalStore(subscribe, () => openedRagId === ragId, () => false);
}
