"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "cn";
import { useWizardDraft } from "@/components/wizard";
import { createBot, type CreatedBot } from "@/lib/api/bot";
import { apiErrorMessage } from "@/lib/api/client";
import { BranchExistsError } from "@/lib/api/rag";
import { isBranchAvailable } from "@/lib/api/repo";
import { setOpenedFromDone } from "@/lib/rag-return";
import { CUSTOM_EMBED_LABEL, type BotDraft } from "../../draft";

type StepState = "done" | "doing" | "todo" | "failed";
// step: 지금 하는 단계 (0 문서 정리 · 1 검색 인덱스 · 2 브랜치에 올리기 · 3 PR 열기)
// failed: 브랜치 이름이 겹침 (이름만 바꾸면 됨) · error: 그 밖의 서버 실패 (그대로 다시 시도)
type Phase =
  | { kind: "running"; step: number }
  | { kind: "done"; result: CreatedBot }
  | { kind: "failed"; branch: string }
  | { kind: "error"; branch: string; step: number; message?: string };

const STEP_COUNT = 4;

// Figma "PR 만드는 중" · "PR 완료" · "PR 실패" (단계 표시 없이 화면 전체를 덮는다)
// 단계는 서버가 알려 주는 진행 상황(GET /pull-requests/{pr_id} 의 progress)으로 움직인다
export function PrCreation({ envText, onBack }: { envText: string; onBack: () => void }) {
  const router = useRouter();
  const { draft, setDraft, getDraft, finishDraft } = useWizardDraft<BotDraft>();
  const [phase, setPhase] = useState<Phase>({ kind: "running", step: 0 });
  const started = useRef(false);

  const recordCount = draft.documents.reduce((sum, d) => sum + d.recordCount, 0);
  const embeddingLabel = draft.embedding === "obot" ? "OBot 임베딩" : CUSTOM_EMBED_LABEL;

  const run = useCallback(
    async (headBranch: string) => {
      let step = 0;
      setPhase({ kind: "running", step });
      const d = getDraft();
      try {
        const result = await createBot(
          {
            savedBotId: d.savedBotId,
            ragId: d.ragId,
            documentIds: d.documents.flatMap((doc) => (doc.serverId ? [doc.serverId] : [])),
            name: d.name,
            role: d.role,
            tone: d.tone,
            language: d.language,
            prompt: d.prompt,
            target: { repo: d.repo, baseBranch: d.baseBranch, headBranch, autoRouter: d.autoRouter },
            confirmPublic: d.confirmedPublic,
          },
          {
            // PR 만 실패해 다시 하면 이 봇을 고친다 (같은 봇을 또 만들지 않게)
            onSaved: (bot) => setDraft({ savedBotId: bot.id }),
            onProgress: (done, total) => {
              step = Math.min(STEP_COUNT - 1, Math.floor((done / Math.max(total, 1)) * STEP_COUNT));
              setPhase({ kind: "running", step });
            },
          },
        );
        finishDraft(); // PR 이 생겼다: 저장본을 지워서 새로고침해도 같은 봇을 또 만들지 않는다
        setPhase({ kind: "done", result });
      } catch (error) {
        setPhase(
          error instanceof BranchExistsError
            ? { kind: "failed", branch: headBranch }
            : { kind: "error", branch: headBranch, step, message: apiErrorMessage(error, "") || undefined },
        );
      }
    },
    [getDraft, setDraft, finishDraft],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run(draft.newBranch);
  }, [run, draft.newBranch]);

  const failed = phase.kind === "failed" || phase.kind === "error";
  const step = phase.kind === "running" || phase.kind === "error" ? phase.step : failed ? 2 : STEP_COUNT;
  const state = (i: number): StepState => (i < step ? "done" : i === step ? (failed ? "failed" : "doing") : "todo");
  const branch = failed ? phase.branch : draft.newBranch;
  const errorMeta = (i: number) => (phase.kind === "error" && step === i ? "실패" : undefined);

  const steps = (
    <ol className="w-full rounded-[16px] bg-app-surface px-6 py-1">
      <StepRow state={state(0)} label={`문서 ${draft.documents.length}개 정리하기`} meta={errorMeta(0) ?? `레코드 ${recordCount}건`} />
      <StepRow state={state(1)} label="검색 인덱스 만들기" meta={errorMeta(1) ?? embeddingLabel} />
      <StepRow
        state={state(2)}
        label={phase.kind === "failed" ? `${branch} 브랜치 만들기` : `${branch} 브랜치에 파일 올리기`}
        meta={phase.kind === "failed" ? "이미 있는 이름이에요" : errorMeta(2)}
      />
      <StepRow state={state(3)} label={`${draft.repo}에 PR 열기`} meta={errorMeta(3)} />
    </ol>
  );

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-canvas px-4 leading-[1.2]">
      {phase.kind === "running" && (
        <div className="mx-auto flex max-w-[520px] flex-col items-center gap-9 pt-[206px] pb-20">
          <span className="flex size-16 items-center justify-center">
            <Image unoptimized src="/icons/spinner-lg.svg" alt="" width={56} height={56} className="animate-spin" />
          </span>
          <Heading title="PR을 만들고 있어요">
            보통 1~3분 걸려요. 문서가 많으면 더 걸릴 수 있어요.
            <br />
            창을 닫아도 계속 진행돼요.
          </Heading>
          {steps}
        </div>
      )}

      {phase.kind === "failed" && (
        <Failed
          repo={draft.repo}
          branch={phase.branch}
          steps={steps}
          onBackToRepo={() => {
            onBack();
            router.push("/bots/new/repo");
          }}
          onRetry={(name) => {
            setDraft({ newBranch: name, newBranchEdited: true });
            run(name);
          }}
        />
      )}

      {phase.kind === "error" && (
        <ServerError
          steps={steps}
          message={phase.message}
          onBackToRepo={() => {
            onBack();
            router.push("/bots/new/repo");
          }}
          onRetry={() => run(phase.branch)}
        />
      )}

      {phase.kind === "done" && <Done result={phase.result} envText={envText} draft={draft} />}
    </div>
  );
}

function Heading({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <h1 className="text-[34px] leading-[1.3] font-bold tracking-[-0.68px] text-app-title">{title}</h1>
      <p className="text-base leading-[1.6] text-app-body">{children}</p>
    </div>
  );
}

function StepRow({ state, label, meta }: { state: StepState; label: string; meta?: string }) {
  return (
    <li className="flex items-center gap-3.5 border-b border-app-divider py-[15px] last:border-b-0">
      {state === "done" && (
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-app-green-soft">
          <Image unoptimized src="/icons/check-green.svg" alt="" width={11.08} height={8.17} />
        </span>
      )}
      {state === "doing" && (
        <span className="flex size-[26px] shrink-0 items-center justify-center">
          <Image unoptimized src="/icons/spinner-md.svg" alt="" width={22} height={22} className="animate-spin" />
        </span>
      )}
      {state === "failed" && (
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-app-danger-soft">
          <Image unoptimized src="/icons/x-red.svg" alt="" width={8.75} height={8.75} />
        </span>
      )}
      {state === "todo" && <span className="size-[26px] shrink-0 rounded-full border-[1.5px] border-app-todo" />}
      <span
        className={cn(
          "min-w-0 flex-1 text-[15px] leading-[1.4]",
          state === "doing" && "font-semibold text-app-text",
          state === "done" && "text-app-text",
          state === "todo" && "text-app-disabled-text",
          state === "failed" && "font-semibold text-app-danger",
        )}
      >
        {label}
      </span>
      {meta && (
        <span className={cn("shrink-0 text-[13px] leading-[1.4]", state === "failed" ? "text-app-danger" : "text-app-muted")}>
          {meta}
        </span>
      )}
    </li>
  );
}

function ServerError({
  steps,
  message,
  onBackToRepo,
  onRetry,
}: {
  steps: React.ReactNode;
  message?: string; // 서버가 이유를 알려 줬으면 그 문구 (없으면 연결 끊김)
  onBackToRepo: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center gap-7 pt-[128px] pb-20">
      <span className="flex size-16 items-center justify-center rounded-full bg-app-danger-soft">
        <Image unoptimized src="/icons/alert-circle.svg" alt="" width={27.75} height={27.75} />
      </span>
      <Heading title="PR을 만들지 못했어요">
        {message ?? "서버와 연결이 잠깐 끊겼어요."}
        <br />
        입력한 내용과 올린 문서는 그대로 있어요.{message ? "" : " 다시 시도해 주세요."}
      </Heading>
      {steps}
      <div className="flex w-full gap-2.5">
        <button
          type="button"
          onClick={onBackToRepo}
          className="h-[50px] flex-1 rounded-[10px] bg-app-soft px-6 text-[15px] leading-[1.4] font-semibold text-app-title"
        >
          레포 선택으로
        </button>
        <button
          type="button"
          onClick={onRetry}
          className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-app-btn px-6 text-[15px] leading-[1.4] font-semibold text-white"
        >
          <Image unoptimized src="/icons/refresh-white.svg" alt="" width={13.33} height={13.33} />
          다시 시도
        </button>
      </div>
    </div>
  );
}

function Failed({
  repo,
  branch,
  steps,
  onBackToRepo,
  onRetry,
}: {
  repo: string;
  branch: string;
  steps: React.ReactNode;
  onBackToRepo: () => void;
  onRetry: (name: string) => void;
}) {
  const [name, setName] = useState(`${branch}-2`);
  // null: 확인 중 · "unknown": 확인 요청이 실패함 (그래도 다시 만들기는 누를 수 있게 둔다)
  const [available, setAvailable] = useState<boolean | null | "unknown">(null);

  useEffect(() => {
    if (!name.trim()) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      isBranchAvailable(repo, name.trim()).then(
        (ok) => !cancelled && setAvailable(ok),
        () => !cancelled && setAvailable("unknown"),
      );
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [repo, name]);

  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center gap-7 pt-[128px] pb-20">
      <span className="flex size-16 items-center justify-center rounded-full bg-app-danger-soft">
        <Image unoptimized src="/icons/alert-circle.svg" alt="" width={27.75} height={27.75} />
      </span>
      <Heading title="PR을 만들지 못했어요">
        {repo}에 {branch} 브랜치가 이미 있어요.
        <br />
        브랜치 이름만 바꾸면 바로 다시 만들 수 있어요.
      </Heading>
      {steps}
      <div className="flex w-full flex-col gap-2.5">
        <label htmlFor="new-branch" className="text-[13px] leading-[1.4] text-app-muted">
          OBot이 만들 브랜치
        </label>
        <div className="flex h-[50px] items-center gap-3 rounded-[10px] border-[1.5px] border-app-btn bg-app-surface px-4">
          <input
            id="new-branch"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setAvailable(null);
            }}
            className="min-w-0 flex-1 bg-transparent text-[15px] leading-[1.4] text-app-text outline-none"
          />
          {available === true && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-app-green-soft px-[11px] py-[5px] text-xs leading-[1.3] font-semibold text-app-green">
              <Image unoptimized src="/icons/check-green-sm.svg" alt="" width={9.25} height={6.75} />
              쓸 수 있어요
            </span>
          )}
          {available === false && (
            <span className="shrink-0 rounded-full bg-app-danger-soft px-[11px] py-[5px] text-xs leading-[1.3] font-semibold text-app-danger">
              이미 있어요
            </span>
          )}
          {available === "unknown" && (
            <span className="shrink-0 rounded-full bg-app-soft px-[11px] py-[5px] text-xs leading-[1.3] font-semibold text-app-body">
              확인하지 못했어요
            </span>
          )}
        </div>
        <p className="flex items-center gap-1.5 text-[13px] leading-[1.4] text-app-muted">
          <Image unoptimized src="/icons/info-sm.svg" alt="" width={12.83} height={12.83} className="m-[0.6px] shrink-0" />
          정리한 문서와 인덱스는 그대로 써요. 처음부터 다시 하지 않아요.
        </p>
      </div>
      <div className="flex w-full gap-2.5">
        <button
          type="button"
          onClick={onBackToRepo}
          className="h-[50px] flex-1 rounded-[10px] bg-app-soft px-6 text-[15px] leading-[1.4] font-semibold text-app-title"
        >
          레포 선택으로
        </button>
        <button
          type="button"
          disabled={available !== true && available !== "unknown"}
          onClick={() => onRetry(name.trim())}
          className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-app-btn px-6 text-[15px] leading-[1.4] font-semibold text-white disabled:opacity-40"
        >
          <Image unoptimized src="/icons/refresh-white.svg" alt="" width={13.33} height={13.33} />
          이 이름으로 다시 만들기
        </button>
      </div>
    </div>
  );
}

function Done({ result, envText, draft }: { result: CreatedBot; envText: string; draft: BotDraft }) {
  const { bot, pr } = result;
  const { keepOnLeave } = useWizardDraft<BotDraft>();
  const [copied, setCopied] = useState(false);

  // 문서를 보고 돌아왔으면 표시를 지운다: 다음에 목록에서 같은 RAG 를 열 때는 "나의 RAG"로 가야 한다
  useLayoutEffect(() => setOpenedFromDone(null), []);

  return (
    <div className="mx-auto flex max-w-[600px] flex-col items-center gap-7 pt-[90px] pb-20">
      <span className="flex size-16 items-center justify-center rounded-full bg-app-green-soft">
        <Image unoptimized src="/icons/check-green-lg.svg" alt="" width={23.25} height={17} />
      </span>
      <Heading title="PR을 열었어요">
        {draft.repo}에 PR #{pr.number}를 보냈어요.
        <br />
        머지하면 바로 챗봇을 쓸 수 있어요.
      </Heading>

      <section className="flex w-full flex-col gap-3.5 rounded-[16px] bg-app-surface px-6 pt-[22px] pb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex items-center gap-1 rounded-full bg-app-green-soft px-[11px] py-[5px] text-xs leading-[1.3] font-semibold text-app-green">
            <Image unoptimized src="/icons/pr-green.svg" alt="" width={10.25} height={10.25} className="m-[0.9px]" />
            Open
          </span>
          {pr.title && <span className="text-[17px] leading-[1.4] font-semibold text-app-text">{pr.title}</span>}
          <span className="text-[17px] leading-[1.4] text-app-pr-muted">#{pr.number}</span>
        </div>
        <p className="text-[13px] leading-[1.4] text-app-muted">
          {draft.repo} · {pr.head} → {pr.base}
        </p>
        <div className="rounded-[10px] bg-canvas px-4 pt-1.5 pb-2">
          <div className="flex items-center justify-between py-2 text-xs leading-[1.4]">
            <span className="text-app-muted">변경된 파일 {pr.files.length}개</span>
            {pr.additions !== undefined && pr.deletions !== undefined && (
              <span className="flex gap-2 font-semibold">
                <span className="text-app-green">+{pr.additions}</span>
                <span className="text-app-danger">−{pr.deletions}</span>
              </span>
            )}
          </div>
          {pr.files.map((file) => (
            <div key={file.path} className="flex items-center justify-between gap-3 py-[9px]">
              <span className="truncate font-mono text-[13px] leading-[1.4] text-app-title">{file.path}</span>
              <span
                className={cn(
                  "shrink-0 rounded-[6px] px-2 py-[3px] text-[11px] leading-[1.3] font-semibold",
                  file.tag === "자동 생성" ? "bg-app-purple-soft text-app-purple" : "bg-app-tag text-app-body",
                )}
              >
                {file.tag}
              </span>
            </div>
          ))}
        </div>
        {pr.mergeable && (
          <p className="flex items-center gap-1.5 text-[13px] leading-[1.4] text-app-green">
            <Image unoptimized src="/icons/check-circle-green.svg" alt="" width={14.67} height={14.67} className="m-[0.67px]" />
            충돌 없이 머지할 수 있어요
          </p>
        )}
      </section>

      <section className="w-full rounded-[16px] bg-app-surface px-6 pt-[18px] pb-1.5">
        <p className="text-[13px] leading-[1.4] text-app-muted">다음에 할 일</p>
        <ol>
          <NextStep
            n={1}
            title="내 서비스 .env에 키 넣기"
            desc={draft.embedding === "obot" ? "OBOT_EMBED_KEY는 값까지 복사해 뒀어요" : "EMBED_로 시작하는 값에 내 API 주소 · 키 · 모델을 넣어 주세요"}
            action={
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(envText);
                  setCopied(true);
                }}
                className="flex h-[34px] shrink-0 items-center gap-2 rounded-full bg-app-green-soft px-3.5 text-[13px] leading-[1.4] font-semibold text-app-green"
              >
                <Image unoptimized src="/icons/copy-green.svg" alt="" width={11.92} height={11.92} className="m-[0.54px]" />
                {copied ? "복사했어요" : "다시 복사"}
              </button>
            }
          />
          <NextStep n={2} title="GitHub에서 PR 리뷰하고 머지하기" desc="바뀐 파일을 확인하고 머지하면 반영돼요" />
          <NextStep n={3} title="챗봇 불러 보기" desc={`POST /obot/bots/${bot.slug}/chat`} mono />
        </ol>
      </section>

      <div className="flex flex-col items-center gap-[18px]">
        <div className="flex flex-wrap justify-center gap-2.5">
          <a
            href={pr.url}
            target="_blank"
            rel="noreferrer"
            className="flex h-[50px] items-center gap-2 rounded-[10px] bg-app-btn px-[26px] text-[15px] leading-[1.4] font-semibold text-white"
          >
            GitHub에서 PR 보기
            <Image unoptimized src="/icons/external-white.svg" alt="" width={13.33} height={13.33} className="m-[1.33px]" />
          </a>
          <Link
            href="/bots"
            className="flex h-[50px] items-center rounded-[10px] bg-app-soft px-[26px] text-[15px] leading-[1.4] font-semibold text-app-title"
          >
            내 봇으로 가기
          </Link>
        </div>
        <Link
          href={`/rags/${draft.ragId}`}
          onNavigate={() => {
            keepOnLeave();
            setOpenedFromDone(draft.ragId ?? null);
          }}
          className="flex items-center gap-1 text-sm leading-[1.4] font-semibold text-app-accent"
        >
          넣은 문서 보기
          <span className="flex size-3.5 items-center justify-center">
            <Image unoptimized src="/icons/chevron-right-green.svg" alt="" width={4.9} height={8.4} />
          </span>
        </Link>
      </div>
    </div>
  );
}

function NextStep({
  n,
  title,
  desc,
  mono,
  action,
}: {
  n: number;
  title: string;
  desc: string;
  mono?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3.5 border-b border-app-divider py-4 last:border-b-0">
      <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-app-soft text-[13px] leading-[1.4] font-semibold text-app-soft-text">
        {n}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 leading-[1.4]">
        <span className="text-[15px] font-semibold text-app-text">{title}</span>
        <span className={cn("truncate text-[13px] text-app-muted", mono && "font-mono")}>{desc}</span>
      </span>
      {action}
    </li>
  );
}
