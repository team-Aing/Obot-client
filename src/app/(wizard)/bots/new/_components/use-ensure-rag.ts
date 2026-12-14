"use client";

import { useCallback, useRef } from "react";
import { useWizardDraft } from "@/components/wizard";
import { startRag } from "@/lib/api/rag";
import type { BotDraft } from "../draft";

/**
 * 이 봇이 쓸 RAG draft 의 id. 아직 없으면 만든다 (명세서 RAG 만들기 ①).
 * 프롬프트 단계가 먼저 부르고(프롬프트 초안에 rag_id 가 필요하다), 문서 단계는 그 RAG 에 문서를 올린다
 */
export function useEnsureRag() {
  const { setDraft, getDraft } = useWizardDraft<BotDraft>();
  const creating = useRef<Promise<string> | null>(null);

  // 한꺼번에 여러 번 불러도(파일 여러 개) RAG 는 하나만 만든다
  return useCallback(() => {
    const { ragId, embedding } = getDraft();
    if (ragId) return Promise.resolve(ragId);
    creating.current ??= startRag(embedding)
      .then(({ ragId }) => {
        setDraft({ ragId, savedEmbedding: embedding });
        return ragId;
      })
      .finally(() => {
        creating.current = null; // 실패했으면 다음에 다시 만들고, 성공했으면 draft 의 ragId 를 쓴다
      });
    return creating.current;
  }, [getDraft, setDraft]);
}
