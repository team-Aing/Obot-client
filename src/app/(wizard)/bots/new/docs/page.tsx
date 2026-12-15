"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { cn } from "cn";
import { ErrorText } from "@/components/ui/error-text";
import { WizardHeading, WizardNext, useWizardDraft } from "@/components/wizard";
import { ACCEPT_DATA_FILES, fileExt, inspectDataFile } from "@/lib/data-file";
import type { DraftDocument, BotDraft } from "../draft";
import { DocCard } from "./_components/doc-card";
import { useRagDocuments } from "./_components/use-rag-documents";

// 백엔드 제한: 파일당 50MB, 계정의 모든 문서를 합쳐 100MB. 건수 제한은 없다
const LIMIT_TEXT = "JSON · JSONL · CSV · 파일당 50MB, 모두 합쳐 100MB까지";

const baseName = (fileName: string) => fileName.replace(/\.[^.]+$/, "");

// Figma "문서 업로드" · "처음 들어왔을 때" · "파일 다시 읽는 중"
export default function BotDocsStep() {
  const router = useRouter();
  const { draft, setDraft } = useWizardDraft<BotDraft>();
  const fileInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { patchDoc, upload, remove, saveNames } = useRagDocuments();

  const docs = draft.documents;
  const errorCount = docs.filter((d) => d.status === "error").length;
  const reading = docs.some((d) => d.status === "reading");
  const unnamed = docs.some((d) => !d.name.trim());

  // 브라우저에서 먼저 읽어 형식 · 건수를 확인하고, 문제없으면 서버에 올린다 (올리는 동안도 "읽는 중")
  async function read(id: string, file: File) {
    try {
      const info = await inspectDataFile(file, (progress) => patchDoc(id, { progress }));
      patchDoc(id, { ...info, progress: 1, error: undefined });
    } catch (e) {
      patchDoc(id, {
        status: "error",
        error: e instanceof Error ? e.message : "파일을 읽지 못했어요",
      });
      return;
    }
    await upload(id, file);
  }

  async function next() {
    setSaving(true);
    setSaveError(null);
    try {
      await saveNames();
      router.push("/bots/new/embedding");
    } catch (e) {
      setSaveError(e instanceof Error && e.message ? e.message : "이름을 저장하지 못했어요. 다시 눌러 주세요");
    } finally {
      setSaving(false);
    }
  }

  function addFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;

    const targetId = replaceTarget.current;
    replaceTarget.current = null;
    if (targetId) {
      const file = list[0];
      patchDoc(targetId, {
        fileName: file.name,
        ext: fileExt(file.name),
        status: "reading",
        progress: 0,
        error: undefined,
      });
      read(targetId, file);
      return;
    }

    const added = list.map((file) => ({
      file,
      doc: {
        id: crypto.randomUUID(),
        name: baseName(file.name),
        fileName: file.name,
        ext: fileExt(file.name),
        recordCount: 0,
        fieldCount: 0,
        status: "reading",
        progress: 0,
      } satisfies DraftDocument,
    }));
    setDraft((prev) => ({
      documents: [...prev.documents, ...added.map((a) => a.doc)],
      ragName: prev.ragName || baseName(list[0].name),
    }));
    added.forEach(({ doc, file }) => read(doc.id, file));
  }

  function pick(targetId: string | null) {
    replaceTarget.current = targetId;
    fileInput.current?.click();
  }

  const hint =
    docs.length === 0
      ? "문서를 1개 이상 올리면 계속할 수 있어요"
      : reading
        ? "문서를 다 읽으면 계속할 수 있어요"
        : unnamed || !draft.ragName.trim()
          ? "데이터와 문서 이름을 채우면 계속할 수 있어요"
          : undefined;

  return (
    <div className="mx-auto max-w-[672px] pt-7">
      <WizardHeading title="봇이 답할 때 쓸 문서를 올려 주세요">
        문서 하나가 검색 단위 하나예요.
        <br />
        문서마다 이름을 붙이면 따로따로 찾아요.
      </WizardHeading>

      <input
        ref={fileInput}
        type="file"
        multiple
        accept={ACCEPT_DATA_FILES}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {docs.length === 0 ? (
        <>
          <div className="mt-[66px] mb-[11.6px] flex justify-between px-[14px] text-[11.84px] text-app-muted">
            <span>문서</span>
            <span>{LIMIT_TEXT}</span>
          </div>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={cn(
              "flex flex-col items-center gap-3.5 rounded-[16px] border-[1.5px] border-dashed bg-app-surface px-6 pt-10 pb-9 text-center",
              dragging ? "border-app-btn" : "border-app-dashed",
            )}
          >
            <span className="flex size-[52px] items-center justify-center rounded-full bg-app-icon-bg">
              <Image unoptimized src="/icons/upload.svg" alt="" width={20} height={20} />
            </span>
            <div className="flex flex-col gap-1.5 leading-[1.4]">
              <p className="text-[17px] font-semibold text-app-text">파일을 끌어다 놓거나 눌러서 골라 주세요</p>
              <p className="text-sm text-app-muted">JSON · JSONL · CSV 파일을 여러 개 한 번에 올릴 수 있어요</p>
            </div>
            <button
              type="button"
              onClick={() => pick(null)}
              className="flex h-10 items-center gap-2 rounded-[10px] border border-app-outline bg-app-surface px-[18px] text-sm leading-[1.4] font-semibold text-app-title"
            >
              <Image unoptimized src="/icons/file.svg" alt="" width={11.25} height={13.75} className="mx-[1.9px]" />
              파일 고르기
            </button>
          </div>
          <div className="mt-[17px] flex gap-2.5 rounded-[12px] bg-app-soft px-[18px] py-3.5">
            <Image unoptimized src="/icons/info-lg.svg" alt="" width={14.67} height={14.67} className="mt-[1.5px] shrink-0 self-start" />
            <p className="text-[13px] leading-[1.5] text-app-body">
              파일 하나가 문서 하나가 돼요. 한 행(한 항목)이 상품 하나, 질문 하나처럼 정보 한 건이면 가장 잘 찾아요.
            </p>
          </div>
          <div className="mt-[100px]">
            <WizardNext disabled hint={hint} onClick={() => {}} />
          </div>
        </>
      ) : (
        <>
          <label className="mt-[38px] block">
            <span className="block px-[14px] text-[11.84px] text-app-muted">데이터 이름</span>
            <input
              value={draft.ragName}
              onChange={(e) => setDraft({ ragName: e.target.value })}
              placeholder="예: 상품 안내"
              className="mt-[11.5px] h-[50.32px] w-full rounded-[14.8px] bg-app-surface px-[15px] text-[16.28px] text-app-title outline-none placeholder:text-app-faint focus:ring-[1.5px] focus:ring-app-btn"
            />
          </label>

          <div className="mt-[29.6px] mb-[11px] flex justify-between gap-3 px-[14px] text-[11.84px] text-app-muted">
            <span>문서 {docs.length}개</span>
            <span className="text-right">{LIMIT_TEXT}</span>
          </div>
          <ul className="flex flex-col gap-[11.8px]">
            {docs.map((doc, i) => (
              <DocCard
                key={doc.id}
                index={i}
                doc={doc}
                onRename={(name) => patchDoc(doc.id, { name })}
                onRemove={() => remove(doc)}
                onPickFile={() => pick(doc.id)}
              />
            ))}
          </ul>

          <div className="mt-2 flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => pick(null)}
              className="flex h-[35.52px] shrink-0 items-center gap-[7px] rounded-full bg-app-surface px-[17.76px] text-[13.32px] font-bold text-app-accent"
            >
              <Image unoptimized src="/icons/plus-green.svg" alt="" width={11.96} height={11.96} />
              문서 추가
            </button>
            {errorCount > 0 && (
              <p className="pt-1 text-right text-[11.1px] text-app-danger">
                오류가 있는 문서 {errorCount}개는 고치거나 빼야 계속할 수 있어요
              </p>
            )}
          </div>

          <div className="mt-[50px] flex flex-col items-center gap-3">
            <WizardNext disabled={Boolean(hint) || errorCount > 0 || saving} hint={hint} onClick={next} />
            {saveError && <ErrorText>{saveError}</ErrorText>}
          </div>
        </>
      )}
    </div>
  );
}
