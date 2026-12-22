"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";
import { BotForm, type BotFormValue } from "@/components/bot-form";
import { ErrorText } from "@/components/ui/error-text";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { deleteBot, generatePrompt, saveBot } from "@/lib/api/bot";
import { apiErrorMessage } from "@/lib/api/client";
import { TimeAgo } from "@/components/time-ago";
import { josa } from "@/lib/text";
import { botStatusBadge, type StatusTone } from "@/lib/status";
import type { Bot, Rag } from "@/lib/types";

const PREVIEW_LINES = 3;

const BADGE_STYLE: Record<StatusTone, string> = {
  amber: "bg-app-amber-soft text-app-amber",
  purple: "bg-app-purple-soft text-app-purple",
  green: "bg-app-green-soft text-app-green",
  red: "bg-app-danger-soft text-app-danger",
  gray: "bg-app-soft text-app-body",
};

function statusBadge(bot: Bot): [string, string] {
  const badge = botStatusBadge(bot);
  return [badge.label, BADGE_STYLE[badge.tone]];
}

// isLastBot: 데이터를 쓰는 마지막 봇이면 서버가 데이터까지 함께 지운다 (명세서 F-13)
export function BotEdit({ bot, rags, isLastBot }: { bot: Bot; rags: Rag[]; isLastBot: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState<BotFormValue>({
    name: bot.name,
    ragId: bot.ragId,
    documentIds: bot.documentIds,
    role: bot.role,
    tone: bot.tone,
    language: bot.language,
  });
  const [prompt, setPrompt] = useState(bot.prompt);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null); // 아래 버튼 근처에 띄우는 실패 안내
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false); // 저장 안 한 수정이 있을 때 "취소" 확인 창

  const rag = rags.find((r) => r.id === form.ragId);
  const lines = prompt.split("\n").filter((l) => l.trim());
  const [badge, badgeStyle] = statusBadge(bot);

  async function regenerate() {
    setGenerating(true);
    setError(null);
    try {
      setPrompt(
        await generatePrompt({
          name: form.name,
          role: form.role,
          ragId: bot.ragId,
          documentIds: form.documentIds,
          documentNames: rag?.documents.filter((d) => form.documentIds.includes(d.id)).map((d) => d.name) ?? [],
          tone: form.tone,
          language: form.language,
        }),
      );
    } catch {
      setError("프롬프트를 다시 만들지 못했어요. 지금 프롬프트는 그대로예요.");
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const saved = await saveBot({ id: bot.id, ...form, prompt });
      router.push(`/bots?saved=${saved.id}&name=${encodeURIComponent(saved.name)}`);
    } catch {
      setError("저장하지 못했어요. 잠시 뒤 다시 해 주세요.");
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setDeleteError(null);
    try {
      await deleteBot(bot.id, isLastBot);
      router.push("/bots");
    } catch (e) {
      setDeleteError(apiErrorMessage(e, "삭제하지 못했어요. 잠시 뒤 다시 해 주세요."));
      setBusy(false);
    }
  }

  const dirty =
    prompt !== bot.prompt ||
    form.name !== bot.name ||
    form.ragId !== bot.ragId ||
    form.role !== bot.role ||
    form.tone !== bot.tone ||
    form.language !== bot.language ||
    [...form.documentIds].sort().join() !== [...bot.documentIds].sort().join(); // 다시 고르면 끝에 붙으므로 순서는 보지 않는다

  const canSave = form.name.trim() && form.documentIds.length > 0 && prompt.trim() && !generating;

  return (
    <div className="relative min-h-dvh flex-1 bg-canvas pb-20 leading-[1.2]">
      <Link
        href="/bots"
        onClick={(e) => {
          if (!dirty) return;
          e.preventDefault();
          setLeaving(true);
        }}
        className="absolute top-[19px] right-4 text-[15px] text-app-title sm:right-8"
      >
        취소
      </Link>
      <Modal open={leaving} onOpenChange={setLeaving} title="수정한 내용을 버릴까요?" description="저장하지 않은 수정은 사라져요.">
        <ModalActions>
          <ModalButton variant="secondary" onClick={() => router.push("/bots")}>
            버리고 나가기
          </ModalButton>
          <ModalButton variant="dark" onClick={() => setLeaving(false)}>
            계속 수정
          </ModalButton>
        </ModalActions>
      </Modal>

      <div className="mx-auto max-w-[642.4px] px-4 pt-[155px]">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-[38.54px] font-bold text-app-title">{bot.name} 수정</h1>
          <p className="mt-4 text-[16.06px] text-app-body">바꾼 내용은 저장하고 PR을 보내야 레포에 반영돼요.</p>
          <div className="mt-[11px] flex items-center gap-2">
            <span className={cn("rounded-full px-[11px] py-[5px] text-xs leading-[1.3] font-semibold", badgeStyle)}>
              {badge}
            </span>
            <span className="text-[13px] leading-[1.4] text-app-faint">마지막 저장 <TimeAgo date={bot.updatedAt} /></span>
          </div>
        </div>

        <div className="mt-[46px]">
          <BotForm value={form} onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))} rags={rags} />
        </div>

        <p className="mt-[30px] mb-[9px] px-[21px] text-[11.24px] text-app-muted">지금 시스템 프롬프트</p>
        {editingPrompt ? (
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            aria-label="시스템 프롬프트"
            rows={9}
            autoFocus
            className="w-full rounded-[12px] bg-bot-card px-[21px] py-[18px] text-sm leading-[1.7] text-app-body outline-none focus:ring-[1.5px] focus:ring-app-btn"
          />
        ) : (
          <div className="flex flex-col gap-2.5 rounded-[12px] bg-bot-card px-[21px] py-[18px]">
            <div aria-busy={generating} className={cn("text-sm leading-[1.7] text-app-body", generating && "animate-pulse")}>
              {generating
                ? "AI가 프롬프트를 다시 다듬고 있어요..."
                : lines.slice(0, PREVIEW_LINES).map((line, i) => (
                    <p key={i} className="truncate">
                      {line}
                    </p>
                  ))}
            </div>
            <div className="flex items-center justify-between leading-[1.4]">
              <span className="text-[13px] text-app-pr-muted">
                {lines.length > PREVIEW_LINES ? `외 ${lines.length - PREVIEW_LINES}줄` : ""}
              </span>
              <button
                type="button"
                disabled={generating}
                onClick={() => setEditingPrompt(true)}
                className="flex items-center gap-1 text-[13px] font-semibold text-app-purple"
              >
                직접 고치기
                <span className="flex size-[13px] items-center justify-center">
                  <Image unoptimized src="/icons/chevron-right-purple.svg" alt="" width={4.55} height={7.8} />
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="mt-11 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={regenerate}
            disabled={generating}
            className="flex h-[50px] items-center gap-2 rounded-[10px] bg-app-soft px-6 text-[15px] leading-[1.4] font-semibold text-app-title disabled:opacity-50"
          >
            <Image unoptimized src="/icons/sparkle-dark.svg" alt="" width={13.75} height={13.75} className="m-[0.6px]" />
            프롬프트 다시 만들기
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!canSave || busy}
            className="h-[50px] rounded-[10px] bg-app-btn px-[30px] text-[15px] leading-[1.4] font-semibold text-white disabled:bg-app-disabled disabled:text-app-disabled-text"
          >
            변경사항 저장
          </button>
        </div>
        {error && <ErrorText className="mt-3 text-center">{error}</ErrorText>}
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="flex items-center gap-1.5 text-sm leading-[1.4] text-app-danger"
          >
            <Image unoptimized src="/icons/trash-red.svg" alt="" width={11.67} height={12.83} className="m-[0.6px]" />
            이 봇 삭제
          </button>
        </div>
      </div>

      <Modal
        open={deleting}
        onOpenChange={(open) => {
          setDeleting(open);
          if (!open) setDeleteError(null);
        }}
        title={`${bot.name}${josa(bot.name, "을", "를")} 삭제할까요?`}
        description={
          <>
            {isLastBot
              ? "이 봇이 쓰던 문서 · 검색 데이터 · OBot 키도 함께 지워지고 되돌릴 수 없어요."
              : "OBot에서는 바로 사라져요. 데이터는 다른 봇이 쓰고 있어서 남아요."}
            <br />
            레포에 들어간 파일과 열려 있는 PR은 그대로 남으니 GitHub에서 정리해 주세요.
          </>
        }
      >
        <div className="flex items-center gap-2 rounded-[10px] bg-app-danger-soft px-[14px] py-3">
          <Image unoptimized src="/icons/alert.svg" alt="" width={13.76} height={12.51} className="shrink-0" />
          <p className="text-[13px] leading-[1.4] text-app-danger-text">
            {isLastBot
              ? "이 OBot 키를 쓰는 챗봇은 바로 멈춰요"
              : `레포에서 파일을 지우면 POST /obot/bots/${bot.slug}/chat 주소도 없어져요`}
          </p>
        </div>
        {deleteError && <ErrorText>{deleteError}</ErrorText>}
        <ModalActions>
          <ModalButton variant="secondary" onClick={remove} disabled={busy}>
            삭제하기
          </ModalButton>
          <ModalButton variant="dark" onClick={() => setDeleting(false)}>
            취소
          </ModalButton>
        </ModalActions>
      </Modal>
    </div>
  );
}
