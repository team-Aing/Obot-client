"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ErrorText } from "@/components/ui/error-text";
import { FileCard } from "@/components/ui/file-card";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { apiErrorMessage } from "@/lib/api/client";
import { addRagDocument, renameRagDocument } from "@/lib/api/rag";
import { ACCEPT_DATA_FILES, inspectDataFile, slugFromFileName, type DataFileInfo } from "@/lib/data-file";
import type { RagDocument } from "@/lib/types";

// Figma "상세 · 문서 추가"
export function AddDocumentModal({
  open,
  onOpenChange,
  ragId,
  ragName,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ragId: string;
  ragName: string;
  onAdded: (doc: RagDocument) => void;
}) {
  const [name, setName] = useState("");
  const [file, setFile] = useState<(DataFileInfo & { file: File }) | null>(null); // 읽은 정보 + 서버에 올릴 원본 파일
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function reset() {
    setName("");
    setFile(null);
    setError(null);
    setSubmitError(null);
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    try {
      setFile({ ...(await inspectDataFile(f)), file: f });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "파일을 읽지 못했어요");
    }
  }

  async function submit() {
    if (!file || !name.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const doc = await addRagDocument(ragId, {
        name: name.trim(),
        fileName: file.fileName,
        recordCount: file.recordCount,
        file: file.file,
      });
      onAdded(doc);
      reset();
    } catch (e) {
      setSubmitError(apiErrorMessage(e, "문서를 올리지 못했어요. 잠시 뒤 다시 해 주세요."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
      width={520}
      title="문서 추가"
      description={`${ragName}에 문서를 하나 더 넣어요.`}
    >
      <label className="flex flex-col gap-2">
        <span className="text-[13px] leading-[1.4] text-app-muted">문서 이름</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 반품 정책"
          className="h-12 rounded-[10px] border-[1.5px] border-app-divider bg-app-surface px-4 text-[15px] leading-[1.4] text-app-text outline-none placeholder:text-app-faint focus:border-app-btn"
        />
        <span className="text-xs leading-[1.4] text-app-faint">
          챗봇 API 주소에 쓰여요 · POST /obot/rag/{file ? slugFromFileName(file.fileName) : "…"}/chat
        </span>
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] leading-[1.4] text-app-muted">파일</span>
        {file ? (
          <FileCard
            fileName={file.fileName}
            meta={`레코드 ${file.recordCount}건 · 필드 ${file.fieldCount}개`}
            action={
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="shrink-0 text-[13px] leading-[1.4] font-medium text-app-accent"
              >
                바꾸기
              </button>
            }
          />
        ) : (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex h-[62px] items-center justify-center rounded-[12px] border-[1.5px] border-dashed border-app-divider text-[14px] text-app-muted"
          >
            CSV · JSON · JSONL 파일 고르기
          </button>
        )}
        {error && <span className="text-xs text-app-danger">{error}</span>}
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT_DATA_FILES}
          className="hidden"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <div className="flex items-center gap-2 rounded-[10px] bg-canvas px-[14px] py-3">
        <Image unoptimized src="/icons/info.svg" alt="" width={13.75} height={13.75} className="m-[0.6px]" />
        <p className="text-[13px] leading-[1.4] text-app-body">
          추가한 문서는 변경사항 PR을 보내야 레포에 반영돼요.
        </p>
      </div>

      {submitError && <ErrorText>{submitError}</ErrorText>}
      <ModalActions>
        <ModalButton variant="secondary" onClick={() => onOpenChange(false)}>
          취소
        </ModalButton>
        <ModalButton onClick={submit} disabled={submitting || !file || !name.trim()}>
          추가하기
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}

// 문서 이름 수정 (명세서 35). 피그마 프레임이 없어 "상세 · 문서 추가" 창과 같은 모양으로 만든다
export function RenameDocumentModal({
  ragId,
  doc,
  onCancel,
  onRenamed,
}: {
  ragId: string;
  doc: RagDocument | null;
  onCancel: () => void;
  onRenamed: (docId: string, name: string) => void;
}) {
  return (
    <Modal
      open={doc !== null}
      onOpenChange={(next) => !next && onCancel()}
      width={520}
      title="문서 이름 수정"
      description={doc ? `${doc.name} 문서의 이름을 바꿔요.` : undefined}
    >
      {/* 창을 열 때마다 지금 이름으로 다시 채운다 */}
      {doc && <RenameForm key={doc.id} ragId={ragId} doc={doc} onCancel={onCancel} onRenamed={onRenamed} />}
    </Modal>
  );
}

function RenameForm({
  ragId,
  doc,
  onCancel,
  onRenamed,
}: {
  ragId: string;
  doc: RagDocument;
  onCancel: () => void;
  onRenamed: (docId: string, name: string) => void;
}) {
  const [name, setName] = useState(doc.name);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = name.trim();
  const canSave = next !== "" && next !== doc.name && !submitting;

  async function submit() {
    if (!canSave) return;
    setSubmitting(true);
    setError(null);
    try {
      const saved = await renameRagDocument(ragId, doc.id, next);
      onRenamed(doc.id, saved.name);
    } catch {
      setError("이름을 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <label className="flex flex-col gap-2">
        <span className="text-[13px] leading-[1.4] text-app-muted">문서 이름</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          aria-label="문서 이름"
          placeholder="예: 반품 정책"
          className="h-12 rounded-[10px] border-[1.5px] border-app-divider bg-app-surface px-4 text-[15px] leading-[1.4] text-app-text outline-none placeholder:text-app-faint focus:border-app-btn"
        />
        <span className="text-xs leading-[1.4] text-app-faint">
          챗봇 API 주소는 그대로예요 · POST /obot/rag/{doc.slug}/chat
        </span>
      </label>

      <div className="flex items-center gap-2 rounded-[10px] bg-canvas px-[14px] py-3">
        <Image unoptimized src="/icons/info.svg" alt="" width={13.75} height={13.75} className="m-[0.6px]" />
        <p className="text-[13px] leading-[1.4] text-app-body">바꾼 이름은 변경사항 PR을 보내야 레포에 반영돼요.</p>
      </div>

      {error && <ErrorText>{error}</ErrorText>}
      <ModalActions>
        <ModalButton variant="secondary" onClick={onCancel}>
          취소
        </ModalButton>
        <ModalButton onClick={submit} disabled={!canSave}>
          저장
        </ModalButton>
      </ModalActions>
    </>
  );
}

// 공개 레포에 변경사항 PR 을 보내기 전 확인 (봇 만들기의 PR 단계와 같은 문구)
export function PublicRepoModal({
  open,
  repo,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  repo: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onCancel()}
      title="공개 레포예요. 문서가 그대로 공개돼요"
      description={
        <>
          {repo}는 누구나 볼 수 있는 레포예요.
          <br />
          바뀐 문서 내용도 PR에 그대로 들어가서 누구나 볼 수 있어요.
        </>
      }
    >
      <ModalActions>
        <ModalButton variant="secondary" onClick={onCancel}>
          취소
        </ModalButton>
        <ModalButton variant="dark" onClick={onConfirm}>
          공개돼도 괜찮아요
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}

// Figma "상세 · 문서 삭제 확인"
export function DeleteDocumentModal({
  doc,
  onCancel,
  onConfirm,
  busy,
  error,
}: {
  doc: RagDocument | null;
  onCancel: () => void;
  onConfirm: (doc: RagDocument) => void;
  busy?: boolean;
  error?: string | null; // 삭제 요청이 실패했을 때 안내
}) {
  return (
    <Modal
      open={doc !== null}
      onOpenChange={(next) => !next && onCancel()}
      title={`${doc?.name ?? ""} 문서를 삭제할까요?`}
      description={
        <>
          삭제하면 챗봇이 이 문서에서 더 이상 찾지 않아요.
          <br />
          변경사항 PR을 보내야 레포에서도 지워져요.
        </>
      }
    >
      {doc && (
        <>
          <FileCard fileName={doc.fileName} meta={`레코드 ${doc.recordCount}건`} />
          <div className="flex items-center gap-2 rounded-[10px] bg-app-danger-soft px-[14px] py-3">
            <Image unoptimized src="/icons/alert.svg" alt="" width={13.76} height={12.51} className="shrink-0" />
            <p className="text-[13px] leading-[1.4] text-app-danger-text">
              POST /obot/rag/{doc.slug}/chat 주소도 함께 없어져요
            </p>
          </div>
          {error && <ErrorText>{error}</ErrorText>}
          <ModalActions>
            <ModalButton variant="secondary" disabled={busy} onClick={() => onConfirm(doc)}>
              삭제하기
            </ModalButton>
            <ModalButton variant="dark" onClick={onCancel}>
              취소
            </ModalButton>
          </ModalActions>
        </>
      )}
    </Modal>
  );
}

// Figma "상세 · 키 재발급 확인"
export function ReissueKeyModal({
  open,
  onOpenChange,
  label,
  keyMasked,
  onConfirm,
  busy,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string; // 다시 발급할 키 이름
  keyMasked: string;
  onConfirm: () => void;
  busy?: boolean;
  error?: string | null; // 재발급 요청이 실패했을 때 안내
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`${label}를 다시 발급할까요?`}
      description={
        <>
          지금 쓰는 키는 바로 멈춰요.
          <br />
          새 키를 내 서비스 .env에 넣기 전까지 챗봇이 답하지 못해요.
        </>
      }
    >
      <div className="flex items-center gap-2.5 rounded-[12px] bg-app-amber-soft px-4 py-3.5">
        <Image unoptimized src="/icons/key-amber.svg" alt="" width={14.39} height={14} className="shrink-0" />
        <div className="flex flex-col gap-[3px] leading-[1.4]">
          <span className="text-xs text-app-amber">멈추는 키</span>
          <span className="font-mono text-sm text-app-amber-ink">{keyMasked}</span>
        </div>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <ModalActions>
        <ModalButton variant="secondary" onClick={() => onOpenChange(false)}>
          취소
        </ModalButton>
        <ModalButton variant="danger" disabled={busy} onClick={onConfirm}>
          다시 발급하기
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}

// Figma "상세 · 새 키 발급됨"
export function NewKeyModal({ name, newKey, onClose }: { name: string; newKey: string | null; onClose: () => void }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const line = `${name}=${newKey ?? ""}`;

  function close() {
    if (!saved) return;
    setSaved(false);
    setCopied(false);
    onClose();
  }

  return (
    <Modal
      open={newKey !== null}
      onOpenChange={(next) => !next && close()}
      width={520}
      title="새 키를 발급했어요"
      description={
        <>
          아래 키를 내 서비스 .env에 넣어 주세요.
          <br />창을 닫은 뒤에도 데이터 상세의 복사 버튼으로 다시 복사할 수 있어요.
        </>
      }
      icon={
        <span className="flex size-12 items-center justify-center rounded-full bg-app-green-soft">
          <Image unoptimized src="/icons/key-green.svg" alt="" width={21.59} height={21} />
        </span>
      }
    >
      <div className="flex items-center gap-3 rounded-[12px] bg-app-btn py-4 pr-4 pl-[18px]">
        <p className="min-w-0 flex-1 font-mono text-[13px] leading-[1.4] break-all text-app-key-text">{line}</p>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard?.writeText(line);
            setCopied(true);
          }}
          className="flex h-8 shrink-0 items-center gap-2 rounded-[8px] bg-app-surface px-3 text-[13px] leading-[1.4] font-semibold text-app-title"
        >
          <Image unoptimized src="/icons/copy.svg" alt="" width={11.92} height={11.92} className="m-[0.54px]" />
          {copied ? "복사됨" : "복사"}
        </button>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          className="peer sr-only"
        />
        <span className="flex size-5 items-center justify-center rounded-[6px] border-[1.5px] border-app-btn bg-app-surface peer-checked:bg-app-btn peer-focus-visible:ring-2 peer-focus-visible:ring-app-btn/30">
          {saved && <Image unoptimized src="/icons/check-white.svg" alt="" width={10.29} height={7.58} />}
        </span>
        <span className="text-sm leading-[1.4] text-app-title">새 키를 내 서비스 .env에 넣었어요</span>
      </label>
      <ModalActions>
        <ModalButton onClick={close} disabled={!saved}>
          확인
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}
