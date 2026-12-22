"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ErrorText } from "@/components/ui/error-text";
import { useWizardDraft } from "@/components/wizard";
import { BOT_NAME_MAX, BOT_ROLE_MAX, TONE_LABEL, generatePrompt } from "@/lib/api/bot";
import { ApiError, apiErrorMessage } from "@/lib/api/client";
import { josa } from "@/lib/text";
import { useEnsureRag } from "../../_components/use-ensure-rag";
import type { BotDraft } from "../../draft";

const SKELETON = [360, 0, 470, 520, 330, 260, 420];

const AI_FAILED = "AI가 응답하지 않았어요. 위의 다시 만들기를 눌러 주세요.";

function failReason(e: unknown) {
  const code = e instanceof ApiError ? e.code : undefined;
  if (code === "VALIDATION_ERROR")
    return `적어 주신 내용을 보낼 수 없어요. 이름은 ${BOT_NAME_MAX}자, 역할은 ${BOT_ROLE_MAX.toLocaleString("ko-KR")}자까지 쓸 수 있으니 이전 단계에서 줄여 주세요.`;
  return code === "LLM_ERROR" ? AI_FAILED : apiErrorMessage(e, AI_FAILED);
}

// 봇 만들기 2단계: 적은 역할을 AI가 시스템 프롬프트로 다듬는다. 문서는 다음 단계에서 넣는다
export function BotPromptStep() {
  const router = useRouter();
  const { draft, setDraft } = useWizardDraft<BotDraft>();
  const ensureRag = useEnsureRag();
  const [generating, setGenerating] = useState(!draft.prompt);
  const [failed, setFailed] = useState<string | null>(null); // 실패한 이유
  const started = useRef(false);
  const latest = useRef(0); // 마지막 요청 번호: 늦게 온 이전 응답은 버린다

  const generate = useCallback(async () => {
    const request = ++latest.current;
    setGenerating(true);
    setFailed(null);
    try {
      const prompt = await generatePrompt({
        name: draft.name,
        role: draft.role,
        ragId: await ensureRag(), // 백엔드는 rag_id 없이는 프롬프트를 만들지 않는다
        documentIds: draft.documents.flatMap((d) => (d.serverId ? [d.serverId] : [])),
        documentNames: draft.documents.map((d) => d.name),
        tone: draft.tone,
        language: draft.language,
      });
      if (request !== latest.current) return;
      setDraft({ prompt, promptName: draft.name.trim() });
    } catch (e) {
      // 이미 다듬은 프롬프트가 있으면 그대로 두고 실패만 알린다
      if (request === latest.current) setFailed(failReason(e));
    } finally {
      if (request === latest.current) setGenerating(false);
    }
  }, [draft.name, draft.role, draft.documents, draft.tone, draft.language, ensureRag, setDraft]);

  const missingInput = !draft.name.trim() || !draft.role.trim();

  // 이름 · 역할 없이 왔으면(주소로 바로 옴 등) 빈 프롬프트를 만들지 않고 입력 단계로 보낸다
  useEffect(() => {
    if (missingInput && !draft.prompt) router.replace("/bots/new/input");
  }, [missingInput, draft.prompt, router]);

  // Next 16 은 나간 단계를 숨겨 둔다(Activity). 숨겨질 때 처음 상태로 돌려야
  // 역할을 고치고 다시 왔을 때 새로 만든다 (Next 문서 guides/preserving-ui-state)
  useLayoutEffect(
    () => () => {
      latest.current++;
      started.current = false;
      setGenerating(false);
      setFailed(null);
    },
    [],
  );

  // 그리기 전에 시작해서 빈 프롬프트 칸이 잠깐 보이지 않게 한다
  useLayoutEffect(() => {
    if (started.current || draft.prompt || missingInput) return;
    started.current = true;
    generate();
  }, [generate, draft.prompt, missingInput]);

  const missingName = !draft.name.trim();
  // 프롬프트가 있을 때만 이름을 고친다: 만드는 중이면 요청한 이름과 어긋나고, 프롬프트 없이 이름을 비우면 입력 단계로 보내진다
  const canRename = !generating && Boolean(draft.prompt);
  const oldName =
    canRename && !missingName && draft.promptName && draft.promptName !== draft.name.trim() && draft.prompt.includes(draft.promptName)
      ? draft.promptName
      : undefined;

  return (
    <div className="mx-auto max-w-[764.25px] pt-[45px]">
      <div className="text-center">
        <h1 className="text-[44.25px] font-bold text-app-title">
          {generating ? "프롬프트를 다듬고 있어요" : failed && !draft.prompt ? "프롬프트를 만들지 못했어요" : "이렇게 다듬었어요"}
        </h1>
        <p className="mt-[19px] text-[17.94px] leading-[1.6] text-app-body">
          {generating ? (
            <>
              적어 주신 역할과 말투를 살펴보고 있어요.
              <br />
              보통 10초 안에 끝나요.
            </>
          ) : failed && !draft.prompt ? (
            <>
              잠깐 문제가 생겼어요.
              <br />
              다시 만들기를 누르면 처음부터 다시 다듬어요.
            </>
          ) : (
            <>
              적어 주신 역할을 시스템 프롬프트로 바꿨어요.
              <br />
              마음에 안 드는 곳은 바로 고쳐도 돼요.
            </>
          )}
        </p>
      </div>

      <p className="mt-[46px] mb-3 px-[23px] text-[13.16px] text-app-muted">입력한 내용</p>
      <dl className="rounded-[16.74px] bg-bot-card">
        <Row label="봇 이름">
          {canRename ? (
            <input
              value={draft.name}
              onChange={(e) => setDraft({ name: e.target.value })}
              aria-label="봇 이름"
              maxLength={BOT_NAME_MAX}
              placeholder="예: 쇼핑 도우미"
              className="-my-1.5 -mr-2.5 w-full max-w-[320px] rounded-[8px] border border-app-divider bg-transparent px-2.5 py-1.5 text-right outline-none placeholder:text-bot-placeholder focus:ring-[1.5px] focus:ring-app-btn"
            />
          ) : (
            draft.name
          )}
        </Row>
        <Row label="말투 · 언어">{`${TONE_LABEL[draft.tone]} · ${draft.language}`}</Row>
      </dl>
      {oldName && (
        <p role="status" className="mt-3 px-[23px] text-[13.16px] leading-[1.5] text-app-muted">
          프롬프트에 이전 이름 &apos;{oldName}&apos;{josa(oldName, "이", "가")} 남아 있어요. 아래에서 직접 고치거나 다시 만들어 주세요.
        </p>
      )}

      <div className="mt-[39px] mb-3.5 flex items-center justify-between px-[19px] text-[13.75px] text-app-title">
        <span className="flex items-center gap-[9px]">
          {generating ? (
            <Image unoptimized src="/icons/spinner-md.svg" alt="" width={16} height={16} className="animate-spin" />
          ) : (
            <Image unoptimized src="/icons/sparkle-dark-sm.svg" alt="" width={9.42} height={9.42} />
          )}
          {generating ? "AI가 다듬는 중…" : "AI가 다듬은 시스템 프롬프트"}
        </span>
        <button type="button" onClick={generate} disabled={generating || missingName} className="flex items-center gap-[7px] disabled:opacity-40">
          <Image unoptimized src="/icons/refresh-dark.svg" alt="" width={10.52} height={12.55} />
          다시 만들기
        </button>
      </div>

      {generating ? (
        <div aria-busy className="flex min-h-[364.8px] flex-col gap-[15.5px] rounded-[16.74px] bg-bot-card px-[23px] py-[29px]">
          {SKELETON.map((w, i) =>
            w ? (
              <span key={i} className="h-3.5 max-w-full animate-pulse rounded-full bg-bot-skeleton" style={{ width: w }} />
            ) : (
              <span key={i} className="h-3.5" />
            ),
          )}
        </div>
      ) : failed && !draft.prompt ? (
        <div className="flex min-h-[364.8px] flex-col items-center justify-center gap-3 rounded-[16.74px] bg-bot-card px-[23px] py-[29px] text-center">
          <ErrorText className="text-[15px]">{failed}</ErrorText>
          <p className="text-[13.16px] text-app-muted">적어 주신 역할과 말투는 그대로 있어요.</p>
        </div>
      ) : (
        <textarea
          value={draft.prompt}
          onChange={(e) => setDraft({ prompt: e.target.value })}
          aria-label="시스템 프롬프트"
          rows={11}
          className="min-h-[364.8px] w-full rounded-[16.74px] bg-bot-card px-[23px] py-[24px] text-[16.15px] leading-[1.85] text-app-title outline-none focus:ring-[1.5px] focus:ring-app-btn"
        />
      )}
      {failed && draft.prompt && (
        <ErrorText className="mt-3 px-[19px]">프롬프트를 다시 만들지 못했어요. 지금 프롬프트는 그대로예요.</ErrorText>
      )}
      <p className="mt-3 px-[19px] text-[13.16px] text-app-muted">
        {generating ? "적어 주신 역할과 말투·언어 설정을 반영하고 있어요." : "적어 주신 역할과 말투·언어 설정이 반영돼 있어요."}
      </p>

      <div className="mt-[47px] flex flex-col items-center gap-[13px]">
        <button
          type="button"
          disabled={generating || missingName || !draft.prompt.trim()}
          onClick={() => router.push("/bots/new/embedding")}
          className="h-[55px] w-[247.57px] rounded-[12px] bg-app-btn text-[17.94px] font-semibold text-white disabled:bg-app-disabled disabled:text-app-disabled-text"
        >
          임베딩 고르러 가기
        </button>
        <p className="text-[13.16px] text-app-muted">
          {generating
            ? "다 만들면 고쳐 쓸 수 있어요"
            : missingName
              ? "봇 이름을 적어 주세요"
              : "다음 단계에서 이 봇이 답할 때 쓸 문서를 넣어요."}
        </p>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[56.5px] items-center justify-between gap-4 border-b border-app-divider px-[23px] py-3 last:border-b-0">
      <dt className="shrink-0 text-[16.74px] font-medium text-app-text">{label}</dt>
      <dd className="flex min-w-0 flex-1 justify-end text-right text-[15px] text-app-body">{children}</dd>
    </div>
  );
}
