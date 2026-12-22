"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { cn } from "cn";
import { botSourceLabel } from "@/components/bot-form";
import { ErrorText } from "@/components/ui/error-text";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { Toast } from "@/components/ui/toast";
import { botPrPlan, sendBotPr } from "@/lib/api/bot";
import { apiErrorMessage, needsPublicConfirm } from "@/lib/api/client";
import { josa } from "@/lib/text";
import { botStatusBadge, isBotPending, type StatusTone } from "@/lib/status";
import type { Bot, Rag } from "@/lib/types";

const pending = isBotPending;

const CHIP_STYLE: Record<StatusTone, string> = {
  amber: "bg-bot-amber-soft text-app-amber",
  purple: "bg-app-purple-soft text-app-purple",
  green: "bg-app-green-soft text-app-green",
  red: "bg-app-danger-soft text-app-danger",
  gray: "bg-app-soft text-app-body",
};

function StatusChip({ bot }: { bot: Bot }) {
  const badge = botStatusBadge(bot);
  const [label, style] = [badge.label, CHIP_STYLE[badge.tone]];
  return (
    <span
      className={cn(
        "flex h-[21.5px] shrink-0 items-center rounded-full px-[11px] text-[12.56px]",
        style,
      )}
    >
      {label}
    </span>
  );
}

export function BotList({
  initialBots,
  rags,
}: {
  initialBots: Bot[];
  rags: Rag[];
}) {
  const searchParams = useSearchParams();
  const savedId = searchParams.get("saved");
  const savedName = searchParams.get("name");
  const withSaved = (list: Bot[]) => list.map((b) => (b.id === savedId ? { ...b, status: "modified" as const } : b));
  const [bots, setBots] = useState(() => withSaved(initialBots));
  // Next 16 은 나간 화면을 숨겨 두었다가 새로 받은 목록과 함께 다시 보여 준다: 목록이 바뀌면 그걸로 바꾼다
  const [source, setSource] = useState(initialBots);
  if (source !== initialBots) {
    setSource(initialBots);
    setBots(withSaved(initialBots));
  }
  const [confirming, setConfirming] = useState<Bot | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [askPublic, setAskPublic] = useState(false); // 공개 레포라 한 번 더 확인받는 중
  const [toast, setToast] = useState<{
    message: string;
    action?: { label: string; href?: string; onClick?: () => void };
  } | null>(
    savedName
      ? {
          message: `${savedName}${josa(savedName, "을", "를")} 저장했어요. PR을 보내면 레포에 반영돼요`,
          action: savedId
            ? {
                label: "PR 보내기",
                onClick: () => {
                  const bot = initialBots.find((b) => b.id === savedId);
                  if (bot) setConfirming({ ...bot, status: "modified" });
                },
              }
            : undefined,
        }
      : null,
  );
  const closeToast = useCallback(() => setToast(null), []);

  const ragOf = (bot: Bot) => rags.find((r) => r.id === bot.ragId);
  // 실제 API 봇 목록은 rag_id 없이 repo · rag_name 을 바로 준다
  const repoOf = (bot: Bot) => ragOf(bot)?.repo ?? bot.repo;
  const unsent = bots.filter(pending).length;

  function closeConfirm() {
    setConfirming(null);
    setSendError(null);
    setAskPublic(false);
  }

  async function send(bot: Bot) {
    setSending(true);
    setSendError(null);
    let prNumber: number;
    try {
      ({ prNumber } = await sendBotPr(bot.id, askPublic));
    } catch (e) {
      if (needsPublicConfirm(e)) setAskPublic(true);
      else setSendError(apiErrorMessage(e, "PR을 보내지 못했어요. 잠시 뒤 다시 해 주세요."));
      return;
    } finally {
      setSending(false);
    }
    const repo = repoOf(bot);
    setBots((prev) =>
      prev.map((b) =>
        b.id === bot.id ? { ...b, status: "pr_open", prNumber } : b,
      ),
    );
    closeConfirm();
    setToast({
      message: `PR #${prNumber}을 ${repo ?? "레포"}에 보냈어요`,
      action: repo
        ? {
            label: "GitHub에서 보기",
            href: `https://github.com/${repo}/pull/${prNumber}`,
          }
        : undefined,
    });
  }

  const confirmRag = confirming ? ragOf(confirming) : undefined;
  const confirmRepo = confirming ? repoOf(confirming) : undefined;
  const plan = confirming ? botPrPlan(confirming) : null;

  // 공용 헤더와 같은 배경(bg-canvas, (app) 레이아웃)을 그대로 써서 상단바와 본문 색을 맞춘다
  return (
    <div className="min-h-[calc(100dvh-80px)] leading-[1.2]">
      <Toast
        message={toast?.message ?? null}
        action={toast?.action}
        onClose={closeToast}
        duration={6000}
      />

      <div className="mx-auto w-full max-w-[1021px] px-4 pt-[61px] pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[52.62px] font-bold text-app-title">Bot</h1>
            <p className="mt-[13px] text-[17.94px] text-app-muted">
              봇 {bots.length}개
              {bots.length > 0 && (unsent > 0 ? ` · 레포에 보내지 않은 수정 ${unsent}개` : " · 모두 레포에 보냈어요")}
            </p>
          </div>
          {bots.length > 0 && (
            <Link
              href="/bots/new/input"
              className="flex h-[49px] items-center gap-2 rounded-full bg-app-btn px-[26px] text-[16.15px] text-white"
            >
              <Image
                unoptimized
                src="/icons/plus-white-md.svg"
                alt=""
                width={12.36}
                height={12.36}
              />
              봇 만들기
            </Link>
          )}
        </div>

        {bots.length === 0 ? (
          <EmptyBots />
        ) : (
          <ul className="mt-9 overflow-hidden rounded-[19px] bg-bot-card">
            {bots.map((bot) => (
              <li
                key={bot.id}
                className={cn(
                  "flex min-h-[134px] flex-wrap items-center gap-[17px] border-b border-app-divider py-6 pr-6 pl-[25px] transition-colors last:border-b-0",
                  bot.id === savedId && pending(bot) && "bg-bot-avatar",
                )}
              >
                <span className="flex size-[52.62px] shrink-0 items-center justify-center self-start rounded-full bg-bot-avatar">
                  <Image
                    unoptimized
                    src="/icons/bot.svg"
                    alt=""
                    width={18.24}
                    height={16.45}
                  />
                </span>
                {/* 휴대폰에서는 버튼을 아래 줄로 내려 이름 · 설명이 잘리지 않게 한다 */}
                <div className="min-w-0 flex-1 basis-[calc(100%-70px)] sm:basis-0">
                  <div className="flex flex-wrap items-center gap-[9px]">
                    <span className="text-[17.94px] font-bold text-app-text">
                      {bot.name}
                    </span>
                    <StatusChip bot={bot} />
                  </div>
                  <p className="mt-[7px] truncate text-[14.95px] text-app-body">
                    {botSourceLabel(ragOf(bot), bot)}
                  </p>
                  <p className="mt-[6px] truncate text-[13.16px] text-app-body">
                    POST /obot/bots/{bot.slug}/chat
                  </p>
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-[15px]">
                  <Link
                    href={`/bots/${bot.id}`}
                    className="flex h-[38.27px] shrink-0 items-center rounded-full bg-bot-avatar px-[14.8px] text-[14.95px] text-app-title"
                  >
                    수정
                  </Link>
                  {pending(bot) && (
                    <button
                      type="button"
                      onClick={() => setConfirming(bot)}
                      className="flex h-[38.27px] shrink-0 items-center rounded-full bg-app-btn px-[18px] text-[14.95px] text-white"
                    >
                      PR 보내기
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {bots.length > 0 && (
          <p className="mt-10 text-[14.95px] text-app-body">
            봇을 고치면 연결된 데이터의 레포로 PR을 다시 보내야 반영돼요.
            프롬프트만 바뀌니 .env는 그대로예요.
          </p>
        )}
      </div>

      <Modal
        open={confirming !== null}
        onOpenChange={(open) => !open && closeConfirm()}
        width={480}
        title={`${confirming?.name ?? ""} ${confirming?.status === "draft" ? "봇" : "수정"}을 레포에 보낼까요?`}
        description={
          <>
            {confirmRepo}에 PR을 열어요.
            <br />
            바뀌는 건 봇 프롬프트뿐이라 .env는 그대로 둬도 돼요.
          </>
        }
      >
        {confirming && plan && (
          <>
            <dl className="rounded-[12px] bg-bot-summary px-4 py-1 text-sm leading-[1.4]">
              {[
                ["레포", [confirmRepo, confirmRag?.branch].filter(Boolean).join(" · "), false],
                ["OBot이 만들 브랜치", plan.branch, false],
                ["바뀌는 파일", plan.file, true],
              ].map(([k, v, mono]) => (
                <div
                  key={String(k)}
                  className="flex items-center justify-between gap-3 border-b border-app-tag py-2.5 last:border-b-0"
                >
                  <dt className="shrink-0 text-app-muted">{k}</dt>
                  <dd
                    className={cn(
                      "truncate text-app-text",
                      mono && "font-mono",
                    )}
                  >
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            {askPublic && (
              <ErrorText>공개 레포예요. PR에 들어가는 봇 프롬프트를 누구나 볼 수 있어요. 그래도 보낼까요?</ErrorText>
            )}
            {sendError && <ErrorText>{sendError}</ErrorText>}
            <ModalActions>
              <ModalButton
                variant="secondary"
                onClick={closeConfirm}
              >
                취소
              </ModalButton>
              <ModalButton onClick={() => send(confirming)} disabled={sending} className="gap-2">
                <Image
                  unoptimized
                  src="/icons/pr-white.svg"
                  alt=""
                  width={13.33}
                  height={13.33}
                />
                {askPublic ? "공개돼도 괜찮아요" : "PR 보내기"}
              </ModalButton>
            </ModalActions>
          </>
        )}
      </Modal>
    </div>
  );
}

// 봇을 먼저 만들고, 그 봇이 쓸 문서는 만드는 중에 넣는다. bots/new/steps.ts 의 실제 6단계와 같은 순서
const EMPTY_STEPS = ["역할 적기", "프롬프트 확인", "임베딩 고르기", "문서 넣기", "레포 고르기", "PR 보내기"];

// Figma "봇 목록 · 처음 (만든 봇이 없을 때)"
function EmptyBots() {
  return (
    <section className="mt-9 flex flex-col items-center gap-5 rounded-[16px] bg-app-surface px-10 pt-16 pb-14 text-center">
      <span className="flex size-[60px] items-center justify-center rounded-full bg-app-icon-bg">
        <Image
          unoptimized
          src="/icons/bot-lg.svg"
          alt=""
          width={28.1}
          height={25.32}
        />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-[22px] leading-[1.4] font-bold tracking-[-0.22px] text-app-text">
          아직 만든 봇이 없어요
        </h2>
        <p className="text-[15px] leading-[1.6] text-app-muted">
          봇은 넣어 준 문서로만 답해요.
          <br />
          역할을 적고 문서를 넣으면 바로 봇을 만들 수 있어요.
        </p>
      </div>
      <Link
        href="/bots/new/input"
        className="flex h-[50px] items-center gap-2 rounded-full bg-app-btn px-[26px] text-base leading-[1.4] font-semibold text-white"
      >
        <Image
          unoptimized
          src="/icons/plus-white.svg"
          alt=""
          width={16}
          height={16}
          className="p-[2.67px]"
        />
        첫 봇 만들기
      </Link>
      <ol className="flex flex-wrap items-center justify-center gap-2">
        {EMPTY_STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-2">
            {i > 0 && (
              <span
                className="flex size-[14px] items-center justify-center"
                aria-hidden
              >
                <Image
                  unoptimized
                  src="/icons/chevron-right-sm.svg"
                  alt=""
                  width={4.67}
                  height={8.17}
                />
              </span>
            )}
            <span className="flex items-center gap-2 rounded-full bg-canvas py-2 pr-[14px] pl-[10px]">
              <span className="flex size-5 items-center justify-center rounded-[10px] bg-app-raised text-[11px] leading-[1.4] font-bold text-app-soft-text">
                {i + 1}
              </span>
              <span className="text-[13px] leading-[1.4] font-medium text-app-soft-text">
                {step}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
