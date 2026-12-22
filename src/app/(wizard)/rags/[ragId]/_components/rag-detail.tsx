"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { cn } from "cn";
import { DeleteRagModal } from "@/components/delete-rag-modal";
import { Toast } from "@/components/ui/toast";
import { apiErrorMessage, needsPublicConfirm } from "@/lib/api/client";
import {
  deleteRagDocument,
  getRagEmbedKey,
  getRagLlmKey,
  replaceRagDocument,
  reissueEmbedKey,
  sendRagChanges,
} from "@/lib/api/rag";
import { ACCEPT_DATA_FILES, inspectDataFile } from "@/lib/data-file";
import { josa } from "@/lib/text";
import type { Rag, RagDocument } from "@/lib/types";
import { AddDocumentModal, DeleteDocumentModal, NewKeyModal, PublicRepoModal, ReissueKeyModal, RenameDocumentModal } from "./rag-modals";

type DocState = RagDocument & { added?: boolean; renamed?: boolean };

/** .env 에 붙여 넣을 줄. LLM 키는 발급한 사람만 있다 */
async function envLines(ragId: string): Promise<string[]> {
  const [embed, llm] = await Promise.all([getRagEmbedKey(ragId), getRagLlmKey(ragId)]);
  if (!embed) throw new Error("no embed key");
  return [`OBOT_EMBED_KEY=${embed.key}`, ...(llm ? [`OBOT_LLM_KEY=${llm.key}`] : [])];
}

async function copyWhenReady(text: Promise<string>) {
  // 옛 Firefox 에는 ClipboardItem 이 없다
  if (!("ClipboardItem" in window)) return navigator.clipboard.writeText(await text);
  // Safari 는 키를 받아 온 뒤에 쓰면 막는다: 누른 순간 write 를 부르고 내용은 나중에 채운다
  const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
}

const EMBEDDING_LABEL = { obot: "OBot 임베딩", user: "내 임베딩" } as const;

export function RagDetail({ rag }: { rag: Rag }) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const [docs, setDocs] = useState<DocState[]>(rag.documents);
  const [deletedCount, setDeletedCount] = useState(0);
  const [sentPr, setSentPr] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; tone?: "error"; pr?: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null); // 삭제 · 재발급 확인 창 안의 실패 안내
  const [keyMasked, setKeyMasked] = useState(rag.embedKeyMasked);
  const [copied, setCopied] = useState(false);
  const [copying, setCopying] = useState(false);

  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<DocState | null>(null);
  const [renaming, setRenaming] = useState<DocState | null>(null);
  const [askPublic, setAskPublic] = useState(false);
  const [reissuing, setReissuing] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);

  const changed = docs.filter((d) => d.replaced || d.added || d.renamed);
  const changeCount = changed.length + deletedCount;
  const prUrl = (n: number) => `https://github.com/${rag.repo}/pull/${n}`;
  const closeToast = useCallback(() => setToast(null), []);

  function markChanged(next: DocState[]) {
    setDocs(next);
    setSentPr(null);
  }

  async function handleReplaceFile(file: File | undefined) {
    const docId = replaceTarget.current;
    if (!file || !docId) return;
    let info;
    try {
      info = await inspectDataFile(file);
    } catch (e) {
      setToast({ message: e instanceof Error ? e.message : "파일을 읽지 못했어요", tone: "error" });
      return;
    }
    try {
      const result = await replaceRagDocument(rag.id, docId, { ...info, file });
      markChanged(docs.map((d) => (d.id === docId ? { ...d, ...result, replaced: true } : d)));
    } catch (e) {
      setToast({ message: apiErrorMessage(e, "문서를 바꾸지 못했어요. 잠시 뒤 다시 해 주세요."), tone: "error" });
    }
  }

  // 확인 창의 버튼: 실패하면 창을 열어 둔 채 안내하고 다시 누를 수 있게 한다
  async function attempt(action: () => Promise<void>, failMessage: string) {
    setBusy(true);
    setModalError(null);
    try {
      await action();
    } catch {
      setModalError(failMessage);
    } finally {
      setBusy(false);
    }
  }

  function handleDelete(doc: DocState) {
    return attempt(async () => {
      await deleteRagDocument(rag.id, doc.id);
      markChanged(docs.filter((d) => d.id !== doc.id));
      if (!doc.added) setDeletedCount((n) => n + 1);
      setDeleting(null);
    }, "문서를 삭제하지 못했어요. 잠시 뒤 다시 해 주세요.");
  }

  async function handleSend(confirmPublic = false) {
    setBusy(true);
    setAskPublic(false);
    try {
      const { prNumber } = await sendRagChanges(rag.id, confirmPublic);
      setSentPr(prNumber);
      setToast({ message: `변경사항 PR #${prNumber}을 ${rag.repo}에 보냈어요`, pr: prNumber });
    } catch (e) {
      if (needsPublicConfirm(e)) setAskPublic(true);
      else setToast({ message: apiErrorMessage(e, "PR을 보내지 못했어요. 잠시 뒤 다시 해 주세요."), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  function handleReissue() {
    return attempt(async () => {
      const { key, masked } = await reissueEmbedKey(rag.id);
      setKeyMasked(masked);
      setReissuing(false);
      setNewKey(key);
    }, "키를 발급하지 못했어요. 지금 키는 그대로예요.");
  }

  async function handleCopyKey() {
    setCopying(true);
    const lines = envLines(rag.id);
    try {
      await copyWhenReady(lines.then((l) => l.join("\n")));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      setToast({ message: (await lines).length > 1 ? "임베딩 키와 LLM 키를 복사했어요" : "임베딩 키를 복사했어요" });
    } catch {
      setToast({ message: "키를 복사하지 못했어요. 잠시 뒤 다시 해 주세요.", tone: "error" });
    } finally {
      setCopying(false);
    }
  }

  function sentSummary() {
    if (changed.length === 1 && changed[0].replaced && deletedCount === 0) {
      const d = changed[0];
      return `머지하면 ${d.name}${josa(d.name, "이", "가")} ${d.fileName}${josa(d.fileName, "으로", "로")} 바뀌어요.`;
    }
    return `머지하면 바뀐 문서 ${changeCount}개가 레포에 반영돼요.`;
  }

  return (
    <div className="min-h-dvh flex-1 bg-canvas pb-[103px] leading-[1.2]">
      <Toast
        message={toast?.message ?? null}
        tone={toast?.tone}
        action={toast?.pr ? { label: "보기", href: prUrl(toast.pr) } : undefined}
        onClose={closeToast}
      />

      <div className="px-4 pt-[44px] sm:px-[54px]">
        <Link href="/rags" className="inline-flex items-center gap-2.5 text-[15.77px] text-app-back">
          <Image unoptimized src="/icons/chevron-left.svg" alt="" width={8} height={14} />
          나의 RAG
        </Link>
      </div>

      <div className="mx-auto mt-[88px] w-full max-w-[885.4px] px-4">
        <h1 className="text-[45.41px] font-bold text-app-title">{rag.name}</h1>
        <div className="mt-[22px] flex flex-wrap gap-[9.4px]">
          <Chip>
            {rag.repo} · {rag.branch}
          </Chip>
          <Chip>{EMBEDDING_LABEL[rag.embedding]}</Chip>
          {rag.status === "pr_open" ? (
            <PrPill number={rag.prNumber} />
          ) : rag.status === "merged" || rag.status === "changes_pending" ? (
            <Chip className="bg-app-chip-green text-app-green">PR #{rag.prNumber} 머지됨</Chip>
          ) : rag.status === "failed" ? (
            <Chip className="bg-app-danger-soft text-app-danger">PR을 만들지 못했어요</Chip>
          ) : null}
          {sentPr && <PrPill number={sentPr} />}
        </div>

        <div className="mt-[47.6px] mb-4 flex items-center justify-between text-[13.25px]">
          <p className="text-app-muted">문서 {docs.length}개</p>
          <button type="button" onClick={() => setAdding(true)} className="mr-[22.7px] text-app-accent">
            + 문서 추가
          </button>
        </div>

        {/* Figma "문서 목록 (한 칸)": 흰 카드 한 칸에 문서를 가로로, 두 번째 칸부터 왼쪽 구분선 */}
        <ul aria-label="문서 목록" className="flex flex-col rounded-[12px] bg-app-surface py-[18px] sm:flex-row">
          {docs.map((doc, i) => (
            <li
              key={doc.id}
              className={cn(
                "flex min-w-0 flex-1 flex-col gap-1 px-5",
                i > 0 && "mt-4 border-t border-app-divider pt-4 sm:mt-0 sm:border-t-0 sm:border-l sm:pt-0",
              )}
            >
              <p className="flex items-center gap-1.5 text-[15px] font-semibold text-app-text">
                <span className="truncate">{doc.name}</span>
                {(doc.replaced || doc.added || doc.renamed) && (
                  <span className="shrink-0 rounded-[5px] bg-app-purple-soft px-[7px] py-[3px] text-[10.5px] font-bold text-app-purple">
                    {doc.added ? "추가됨" : doc.replaced ? "교체됨" : "이름 바뀜"}
                  </span>
                )}
              </p>
              <p className="truncate text-[12.5px] text-app-muted">
                {doc.fileName} · 레코드 {doc.recordCount}건
              </p>
              <div className="flex gap-3 pt-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    replaceTarget.current = doc.id;
                    replaceInput.current?.click();
                  }}
                  className="font-semibold text-app-strong"
                >
                  교체
                </button>
                <button type="button" onClick={() => setRenaming(doc)} className="font-semibold text-app-strong">
                  이름 수정
                </button>
                <button type="button" onClick={() => setDeleting(doc)} className="text-app-danger">
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
        <input
          ref={replaceInput}
          type="file"
          accept={ACCEPT_DATA_FILES}
          className="hidden"
          onChange={(e) => {
            handleReplaceFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {changeCount > 0 && (
          <div
            className={cn(
              "mt-[17px] flex flex-wrap items-center justify-between gap-3 rounded-[19px] py-[15px] pr-[15px] pl-[22.7px]",
              sentPr ? "bg-app-purple-soft" : "bg-app-soft",
            )}
          >
            <div>
              <p className="text-[17.03px] font-bold text-app-text">
                {sentPr ? `변경사항 PR #${sentPr}을 보냈어요` : `바뀐 문서 ${changeCount}개`}
              </p>
              <p className="mt-[7px] text-[13.25px] text-app-muted">
                {sentPr ? sentSummary() : "머지만 하면 반영돼요. .env는 그대로 둬도 돼요."}
              </p>
            </div>
            {sentPr ? (
              <a
                href={prUrl(sentPr)}
                target="_blank"
                rel="noreferrer"
                className="flex h-[45.41px] w-[174.09px] items-center justify-center gap-[6px] rounded-[13.25px] bg-app-surface text-[15.14px] text-app-title"
              >
                GitHub에서 보기
                <Image unoptimized src="/icons/external.svg" alt="" width={12.5} height={12.5} />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={busy}
                className="h-[45.41px] w-[174.09px] rounded-[13.25px] bg-app-btn text-[15.14px] text-white disabled:opacity-40"
              >
                변경사항 PR 보내기
              </button>
            )}
          </div>
        )}

        {rag.embedding === "obot" && (
          <>
            <p className="mt-[38px] mb-2.5 pl-[22.7px] text-[13.25px] text-app-muted">OBot 키</p>
            <div className="rounded-[19px] bg-app-surface">
              <div className="flex items-center gap-[13.3px] border-b border-app-divider py-[15px] pr-[18.9px] pl-[22.7px]">
                <div className="min-w-0 flex-1">
                  <p className="text-[17.03px] font-medium text-app-text">OBOT_EMBED_KEY</p>
                  <p className="mt-[5px] truncate text-[13.25px] text-app-muted">{keyMasked}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  disabled={copying}
                  className="flex h-[35.95px] min-w-[56.77px] shrink-0 items-center justify-center rounded-full bg-app-mint-soft px-3 text-sm font-semibold text-app-purple"
                >
                  {copied ? "복사됨" : "복사"}
                </button>
                <button
                  type="button"
                  onClick={() => setReissuing(true)}
                  className="flex h-[35.95px] w-[68.12px] shrink-0 items-center justify-center rounded-full bg-app-soft text-[13.25px] font-semibold text-app-strong"
                >
                  재발급
                </button>
              </div>
              <div className="flex items-center justify-between px-[22.7px] py-[23px]">
                <p className="text-[17.03px] font-medium text-app-text">사용량</p>
                <p className="text-[13.25px] text-app-faint">곧 볼 수 있어요</p>
              </div>
            </div>
            <p className="mt-[11.7px] pl-[22.7px] text-[13.25px] text-app-muted">
              이 RAG 전용 키예요. 키가 없거나 틀리면 OBot 서버가 요청을 거부해요.
            </p>
          </>
        )}

        <p className="mt-[31px] mb-3 text-[13.25px] text-app-muted">챗봇 API · 문서별</p>
        <div className="flex flex-col gap-[10.9px] overflow-x-auto rounded-[19px] bg-app-btn px-[22.7px] py-[26px]">
          {docs.map((doc) => (
            <p key={doc.id} className="text-[14.19px] whitespace-nowrap text-app-code-text">
              POST /obot/rag/{doc.slug}/chat
            </p>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setRemoving(true)}
          className="mt-[31px] flex items-center gap-1.5 text-sm leading-[1.4] text-app-danger"
        >
          <Image unoptimized src="/icons/trash-red.svg" alt="" width={11.67} height={12.83} className="m-[0.6px]" />
          이 데이터 삭제
        </button>
      </div>

      <DeleteRagModal
        rag={removing ? rag : null}
        onCancel={() => setRemoving(false)}
        onDeleted={() => {
          setRemoving(false); // 뒤로 가기로 돌아와도 창이 다시 열려 있지 않게
          router.push("/rags");
        }}
      />
      <AddDocumentModal
        open={adding}
        onOpenChange={setAdding}
        ragId={rag.id}
        ragName={rag.name}
        onAdded={(doc) => {
          markChanged([...docs, { ...doc, added: true }]);
          setAdding(false);
        }}
      />
      <RenameDocumentModal
        ragId={rag.id}
        doc={renaming}
        onCancel={() => setRenaming(null)}
        onRenamed={(docId, name) => {
          markChanged(docs.map((d) => (d.id === docId ? { ...d, name, renamed: true } : d)));
          setRenaming(null);
        }}
      />
      <PublicRepoModal
        open={askPublic}
        repo={rag.repo}
        onCancel={() => setAskPublic(false)}
        onConfirm={() => handleSend(true)}
      />
      <DeleteDocumentModal
        doc={deleting}
        onCancel={() => {
          setDeleting(null);
          setModalError(null);
        }}
        onConfirm={handleDelete}
        busy={busy}
        error={modalError}
      />
      <ReissueKeyModal
        open={reissuing}
        onOpenChange={(open) => {
          setReissuing(open);
          if (!open) setModalError(null);
        }}
        keyMasked={keyMasked}
        onConfirm={handleReissue}
        busy={busy}
        error={modalError}
      />
      <NewKeyModal newKey={newKey} onClose={() => setNewKey(null)} />
    </div>
  );
}

function Chip({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "flex h-[26.49px] items-center rounded-full bg-app-chip px-[15px] text-[13.25px] text-app-soft-text",
        className,
      )}
    >
      {children}
    </span>
  );
}

function PrPill({ number }: { number: number }) {
  return (
    <span className="flex h-[26px] items-center gap-[5px] rounded-full bg-app-purple-soft px-3 text-[13.3px] leading-[1.4] text-app-purple">
      <Image unoptimized src="/icons/pr-purple.svg" alt="" width={10.2} height={10.2} className="m-[0.9px]" />
      PR #{number} 열림
    </span>
  );
}
