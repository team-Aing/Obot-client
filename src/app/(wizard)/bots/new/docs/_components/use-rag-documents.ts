"use client";

import { useCallback } from "react";
import { useWizardDraft } from "@/components/wizard";
import {
  addRagDocument,
  deleteRagDocument,
  nameRag,
  renameRagDocument,
  replaceRagDocument,
} from "@/lib/api/rag";
import { useEnsureRag } from "../../_components/use-ensure-rag";
import type { BotDraft, DraftDocument } from "../../draft";

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/**
 * 문서 단계의 서버 저장 (명세서 RAG 만들기 ②).
 * 읽은 파일은 프롬프트 단계에서 만든 RAG 에 바로 올린다 (없으면 만든다). 이름은 다음 단계로 갈 때 저장한다
 */
export function useRagDocuments() {
  const { setDraft, getDraft } = useWizardDraft<BotDraft>();
  const ensureRag = useEnsureRag();

  const patchDoc = useCallback(
    (id: string, patch: Partial<DraftDocument>) =>
      setDraft((prev) => ({ documents: prev.documents.map((d) => (d.id === id ? { ...d, ...patch } : d)) })),
    [setDraft],
  );

  /** 다 읽은 파일을 올린다. 이미 올린 문서면 파일만 바꾼다 */
  const upload = useCallback(
    async (id: string, file: File) => {
      try {
        const ragId = await ensureRag();
        const doc = getDraft().documents.find((d) => d.id === id);
        if (!doc) return; // 올리는 사이에 뺐다
        if (doc.serverId) {
          await replaceRagDocument(ragId, doc.serverId, { fileName: doc.fileName, recordCount: doc.recordCount, file });
          patchDoc(id, { status: "ready" });
        } else {
          const name = doc.name.trim() || doc.fileName.replace(/\.[^.]+$/, "");
          const saved = await addRagDocument(ragId, { name, fileName: doc.fileName, recordCount: doc.recordCount, file });
          patchDoc(id, { status: "ready", serverId: saved.id, savedName: name });
        }
      } catch (e) {
        patchDoc(id, { status: "error", error: message(e, "파일을 올리지 못했어요") });
      }
    },
    [ensureRag, getDraft, patchDoc],
  );

  /** 문서 빼기: 올린 문서면 서버에서 지운 뒤에 뺀다 */
  const remove = useCallback(
    async (doc: DraftDocument) => {
      const { ragId } = getDraft();
      try {
        if (doc.serverId && ragId) await deleteRagDocument(ragId, doc.serverId);
        setDraft((prev) => {
          const documents = prev.documents.filter((d) => d.id !== doc.id);
          // 파일 이름에서 자동으로 채운 데이터 이름은, 파일이 모두 빠지면 같이 비운다
          const autoNamed = prev.ragName === doc.fileName.replace(/\.[^.]+$/, "");
          return documents.length === 0 && autoNamed ? { documents, ragName: "" } : { documents };
        });
      } catch (e) {
        patchDoc(doc.id, { status: "error", error: message(e, "문서를 빼지 못했어요. 다시 눌러 주세요") });
      }
    },
    [getDraft, patchDoc, setDraft],
  );

  /** 다음 단계로 가기 전에: 바뀐 문서 이름과 데이터 이름을 저장한다 */
  const saveNames = useCallback(async () => {
    const { ragId, ragName, savedRagName, documents } = getDraft();
    if (!ragId) throw new Error("문서를 다시 올려 주세요");
    for (const doc of documents) {
      const name = doc.name.trim();
      if (!doc.serverId || name === doc.savedName) continue;
      await renameRagDocument(ragId, doc.serverId, name);
      patchDoc(doc.id, { savedName: name });
    }
    if (ragName.trim() !== savedRagName) {
      const saved = await nameRag(ragId, ragName.trim());
      setDraft({ ragName: saved, savedRagName: saved });
    }
  }, [getDraft, patchDoc, setDraft]);

  return { patchDoc, upload, remove, saveNames };
}
