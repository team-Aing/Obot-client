"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorText } from "@/components/ui/error-text";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { Toast } from "@/components/ui/toast";
import { WizardHeading, useWizardDraft } from "@/components/wizard";
import { getRagEmbedKey, getRagLlmKey, issueRagLlmKey } from "@/lib/api/rag";
import { CUSTOM_EMBED_KEY, CUSTOM_EMBED_LABEL, embeddingSummary, type BotDraft } from "../draft";
import { EnvKeyList, LLM_KEYS } from "./_components/env-key-list";
import { PrCreation } from "./_components/pr-creation";

const llmLines = (obotLlmKey: string) => [
  "# 답변 LLM — 쓰는 것 하나만 채워요",
  ...LLM_KEYS.map((k) => `${k.name}=${k.name === "OBOT_LLM_KEY" ? obotLlmKey : ""}`),
];

// Figma "pr생성" (356:179, 옛 키 영역 대안 A) · "pr생성 · 키 복사됨"
export default function BotPrStep() {
  const { draft, setDraft } = useWizardDraft<BotDraft>();
  const [embedKey, setEmbedKey] = useState<{ key: string; masked: string } | null>(null);
  const [keyFailed, setKeyFailed] = useState(false);
  const [llmKey, setLlmKey] = useState<{ key: string; masked: string } | null>(null);
  const [llmIssuing, setLlmIssuing] = useState(false);
  const [llmFailed, setLlmFailed] = useState(false);
  const llmIssuingRef = useRef(false); // 빠른 두 번 클릭: state 는 다음 렌더에야 바뀐다
  const [toast, setToast] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [askPublic, setAskPublic] = useState(false);
  const closeToast = useCallback(() => setToast(null), []);

  // RAG 를 만들 때 서버가 발급해 둔 키를 받아 둔다. 실패하면 "다시 받기"로 다시 요청한다
  const ragId = draft.ragId;
  const requestKey = useCallback(
    () =>
      (ragId ? getRagEmbedKey(ragId) : Promise.resolve(null)).then(
        (key) => (key ? setEmbedKey(key) : setKeyFailed(true)),
        () => setKeyFailed(true),
      ),
    [ragId],
  );

  function fetchKey() {
    setKeyFailed(false);
    requestKey();
  }

  useEffect(() => {
    if (draft.embedding === "obot") requestKey();
  }, [draft.embedding, requestKey]);

  // OBot LLM 키는 요청할 때만 발급된다. 이미 받은 키가 있으면 보여 주고, 조회 실패는 "발급" 버튼을 그대로 둔다
  useEffect(() => {
    if (!ragId) return;
    getRagLlmKey(ragId).then(
      (key) => {
        if (!key) return;
        setLlmKey(key);
        setLlmFailed(false); // 늦게 온 조회가 키를 주면 앞선 발급 실패 문구는 지운다
      },
      () => {},
    );
  }, [ragId]);

  async function issueLlmKey() {
    if (!ragId || llmIssuingRef.current) return;
    llmIssuingRef.current = true;
    setLlmIssuing(true);
    setLlmFailed(false);
    try {
      setLlmKey(await issueRagLlmKey(ragId));
    } catch {
      setLlmFailed(true);
    } finally {
      llmIssuingRef.current = false;
      setLlmIssuing(false);
    }
  }

  async function copyLlmKey() {
    if (!llmKey) return;
    await navigator.clipboard?.writeText(llmKey.key);
    setToast("OBOT_LLM_KEY 값을 복사했어요");
  }

  const embedRow =
    draft.embedding === "obot"
      ? { name: "OBOT_EMBED_KEY", hint: "OBot 임베딩 키 · 값까지 채워 뒀어요", masked: embedKey?.masked ?? "" }
      : { name: CUSTOM_EMBED_KEY, hint: `${CUSTOM_EMBED_LABEL} 키 · 직접 채워요` };
  const envText = [`${embedRow.name}=${draft.embedding === "obot" ? (embedKey?.key ?? "") : ""}`, "", ...llmLines(llmKey?.key ?? "")].join("\n");

  async function copyEmbedKey() {
    if (!embedKey) return;
    await navigator.clipboard?.writeText(embedKey.key);
    setToast("OBOT_EMBED_KEY 값을 복사했어요");
  }

  async function copyEnv() {
    await navigator.clipboard?.writeText(envText);
    setToast(".env 키를 복사했어요. 내 서비스 .env에 붙여 넣으세요");
  }

  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "봇 이름", value: draft.name },
    { label: "데이터 이름", value: draft.ragName },
    {
      label: "문서",
      value: (
        <span className="flex flex-col items-end gap-[5px] text-xs">
          {draft.documents.map((d) => (
            <span key={d.id}>
              {d.name} {d.fileName}
            </span>
          ))}
        </span>
      ),
    },
    { label: "임베딩", value: embeddingSummary(draft) },
    { label: "레포", value: `${draft.repo} · ${draft.baseBranch}` },
    { label: "라우터 자동 연결", value: draft.autoRouter ? "켬" : "끔" },
  ];

  return (
    <div className="mx-auto max-w-[562px] pt-[26px]">
      <Toast message={toast} onClose={closeToast} />

      <WizardHeading title="이대로 PR을 만들까요?" className="[&_h1]:text-[33px] [&_p]:mt-[15px] [&_p]:text-sm">
        .env 키를 먼저 복사해 두면 머지하고 바로 쓸 수 있어요.
      </WizardHeading>

      <p className="mt-[37px] mb-2 px-[18px] text-[10px] text-app-muted">요약</p>
      <dl className="rounded-[12px] bg-app-surface">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-start justify-between gap-4 border-b border-app-divider px-[18px] py-[13.5px] last:border-b-0"
          >
            <dt className="shrink-0 text-sm font-medium text-app-text">{row.label}</dt>
            <dd className="text-right text-[13px] text-app-body">{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-[26px] mb-[7px] flex items-center justify-between">
        <p className="text-[10px] text-app-accent">내 서비스 .env에 넣을 키</p>
        <button
          type="button"
          onClick={copyEnv}
          className="flex h-[25px] items-center gap-[5px] rounded-full bg-app-env-copy-bg px-[11px] text-[11px] font-medium text-app-accent"
        >
          <Image unoptimized src="/icons/copy-green-sm.svg" alt="" width={9.2} height={9.7} />
          전체 복사
        </button>
      </div>
      <EnvKeyList
        embedKey={embedRow}
        onCopyEmbedKey={copyEmbedKey}
        llmKey={
          llmKey
            ? { masked: llmKey.masked, onCopy: copyLlmKey }
            : ragId
              ? { issuing: llmIssuing, onIssue: issueLlmKey }
              : undefined
        }
      />
      {keyFailed && (
        <div className="mt-2 flex items-center justify-between gap-3 px-[18px]">
          <ErrorText className="text-[11px]">OBot 임베딩 키를 받지 못했어요. PR은 키 없이도 만들 수 있어요.</ErrorText>
          <button
            type="button"
            onClick={fetchKey}
            aria-label="OBOT_EMBED_KEY 다시 받기"
            className="shrink-0 text-[11px] font-semibold text-app-accent"
          >
            다시 받기
          </button>
        </div>
      )}
      {llmFailed && (
        <div className="mt-2 flex items-center justify-between gap-3 px-[18px]">
          <ErrorText className="text-[11px]">OBot LLM 키를 받지 못했어요.</ErrorText>
          <button
            type="button"
            onClick={issueLlmKey}
            disabled={llmIssuing}
            aria-label="OBOT_LLM_KEY 다시 받기"
            className="shrink-0 text-[11px] font-semibold text-app-accent"
          >
            다시 받기
          </button>
        </div>
      )}
      <p className="mt-2 px-[18px] text-[11px] text-app-muted">
        키 값은 PR에 넣지 않고 이름만 .env.example에 넣어요.
      </p>

      <div className="mt-[37px] flex justify-center">
        <button
          type="button"
          onClick={() => (draft.repoPrivate !== true && !draft.confirmedPublic ? setAskPublic(true) : setCreating(true))}
          className="h-11 w-48 rounded-[10px] bg-app-btn text-sm font-semibold text-white"
        >
          PR 생성
        </button>
      </div>

      <Modal
        open={askPublic}
        onOpenChange={setAskPublic}
        title="공개 레포예요. 문서가 그대로 공개돼요"
        description={
          <>
            {draft.repo}는 누구나 볼 수 있는 레포예요.
            <br />
            올린 문서 내용도 PR에 그대로 들어가서 누구나 볼 수 있어요. 비공개 문서라면 비공개 레포를 골라 주세요.
          </>
        }
      >
        <ModalActions>
          <ModalButton variant="secondary" onClick={() => setAskPublic(false)}>
            취소
          </ModalButton>
          <ModalButton
            variant="dark"
            onClick={() => {
              setDraft({ confirmedPublic: true });
              setAskPublic(false);
              setCreating(true);
            }}
          >
            공개돼도 괜찮아요
          </ModalButton>
        </ModalActions>
      </Modal>

      {creating && <PrCreation envText={envText} onBack={() => setCreating(false)} />}
    </div>
  );
}
