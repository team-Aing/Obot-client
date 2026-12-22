"use client";

import { useState } from "react";
import { ErrorText } from "@/components/ui/error-text";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { ApiError, apiErrorMessage } from "@/lib/api/client";
import { deleteRag } from "@/lib/api/rag";

// 데이터(RAG) 삭제 확인: 상세 화면과, 새 봇의 레포 단계(내 데이터가 잡고 있는 레포를 다시 쓸 때)에서 쓴다
export function DeleteRagModal({
  rag,
  onCancel,
  onDeleted,
}: {
  rag: { id: string; name: string } | null;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(id: string) {
    setBusy(true);
    setError(null);
    try {
      await deleteRag(id).catch((e) => {
        if (!(e instanceof ApiError && e.status === 404)) throw e; // 다른 탭에서 이미 지웠다
      });
      onDeleted();
    } catch (e) {
      setError(apiErrorMessage(e, "삭제하지 못했어요. 잠시 뒤 다시 해 주세요."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={rag !== null}
      onOpenChange={(open) => {
        if (open || busy) return;
        setError(null);
        onCancel();
      }}
      title={`“${rag?.name ?? ""}” 데이터를 삭제할까요?`}
      description="문서 · 봇 · OBot 키가 모두 지워지고 되돌릴 수 없어요. 레포에 보낸 데이터라면 봇을 먼저 삭제해야 해요."
    >
      <p className="rounded-[10px] bg-app-danger-soft px-[14px] py-3 text-[13px] leading-[1.6] text-app-danger-text">
        이 데이터의 OBot 키를 쓰는 챗봇은 바로 멈춰요. 레포에 머지된 코드와 열려 있는 PR은 그대로 남으니, PR은 닫고 같은 레포로 다시 만들려면 GitHub에서 obot_rag 폴더를 먼저 지워 주세요.
      </p>
      {error && <ErrorText>{error}</ErrorText>}
      <ModalActions>
        <ModalButton variant="secondary" disabled={busy} onClick={() => rag && remove(rag.id)}>
          삭제하기
        </ModalButton>
        <ModalButton
          variant="dark"
          disabled={busy}
          onClick={() => {
            setError(null);
            onCancel();
          }}
        >
          취소
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}
