"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { BOT_NAME_MAX, BOT_ROLE_MAX, TONE_LABEL } from "@/lib/api/bot";
import type { Bot, BotTone, Rag } from "@/lib/types";

/** 봇 만들기 첫 단계에서 묻는 것: 데이터는 그 뒤 단계에서 넣는다 */
export interface BotBasics {
  name: string;
  role: string;
  tone: BotTone;
  language: string;
}

/** 봇 수정: 이미 연결된 데이터에서 쓸 문서도 고른다 */
export interface BotFormValue extends BotBasics {
  ragId: string;
  documentIds: string[];
}

const LANGUAGES = ["한국어", "English", "日本語"];

// Figma "봇 만들기" · "봇 수정" 입력칸 (봇 이름 · 답할 때 쓸 데이터와 문서 · 봇 역할 · 말투와 언어)
// rags 를 넘기지 않으면(봇 만들기 첫 단계) 데이터 칸을 빼고 그린다: 문서는 다음 단계에서 넣는다
export function BotForm<V extends BotBasics>(props: {
  value: V;
  onChange: (patch: Partial<V>) => void;
  rags?: undefined;
}): React.ReactElement;
export function BotForm(props: {
  value: BotFormValue;
  onChange: (patch: Partial<BotFormValue>) => void;
  rags: Rag[];
}): React.ReactElement;
export function BotForm({
  value,
  onChange,
  rags,
}: {
  value: BotBasics & Partial<BotFormValue>;
  onChange: (patch: Partial<BotFormValue>) => void;
  rags?: Rag[];
}) {
  const documentIds = value.documentIds ?? [];
  const rag = rags?.find((r) => r.id === value.ragId);

  function toggleDoc(id: string) {
    onChange({
      documentIds: documentIds.includes(id) ? documentIds.filter((d) => d !== id) : [...documentIds, id],
    });
  }

  return (
    <div className="flex flex-col">
      <Label htmlFor="bot-name">봇 이름</Label>
      <input
        id="bot-name"
        value={value.name}
        onChange={(e) => onChange({ name: e.target.value })}
        maxLength={BOT_NAME_MAX}
        placeholder="예: 쇼핑 도우미"
        className="h-[51.4px] rounded-[16px] bg-bot-card px-[21px] text-[16.06px] text-app-title outline-none placeholder:text-bot-placeholder focus:ring-[1.5px] focus:ring-app-btn"
      />

      {value.name.length >= BOT_NAME_MAX && <LimitHint>이름은 {BOT_NAME_MAX}자까지 쓸 수 있어요</LimitHint>}

      {rags && <Label className="mt-[30px]">답할 때 쓸 데이터와 문서</Label>}
      {!rags ? null : rags.length === 0 ? (
        <div className="flex items-center gap-3.5 rounded-[16px] bg-bot-card p-[21px]">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bot-avatar">
            <Image unoptimized src="/icons/db-sm.svg" alt="" width={15.83} height={17.42} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1 leading-[1.4]">
            <span className="text-[15px] font-semibold text-app-text">연결할 문서가 아직 없어요</span>
            <span className="text-[13px] text-app-muted">봇은 있는 문서로만 답해요.</span>
          </span>
          <Link
            href="/bots/new/input"
            className="flex h-[38px] shrink-0 items-center gap-2 rounded-full border border-app-outline bg-app-surface px-3.5 text-sm leading-[1.4] font-semibold text-app-title"
          >
            <Image unoptimized src="/icons/plus-dark.svg" alt="" width={9.33} height={9.33} className="m-[2.3px]" />
            새 봇 만들기
          </Link>
        </div>
      ) : (
        <div className="rounded-[16px] bg-bot-card">
          <label className="flex h-[52.6px] items-center justify-between gap-4 border-b border-app-divider px-[21px]">
            <span className="text-[16.06px] font-medium text-app-title">데이터</span>
            <span className="relative flex items-center">
              <select
                value={value.ragId}
                onChange={(e) => onChange({ ragId: e.target.value, documentIds: [] })}
                className="appearance-none bg-transparent pr-5 text-right text-[15px] text-app-body outline-none"
              >
                {rags.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <Image
                unoptimized
                src="/icons/chevron-down.svg"
                alt=""
                width={9.33}
                height={5.33}
                className="pointer-events-none absolute right-0"
              />
            </span>
          </label>
          <div className="px-[21px] pt-4 pb-4">
            <p className="text-[11.24px] text-app-muted">쓸 문서 · {documentIds.length}개 골랐어요</p>
            <div className="mt-[11px] flex flex-wrap gap-[7.5px]">
              {rag?.documents.map((doc) => {
                const on = documentIds.includes(doc.id);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleDoc(doc.id)}
                    className={cn(
                      "flex h-[32.12px] items-center gap-1.5 rounded-full px-[14px] text-[12.04px]",
                      on ? "bg-app-btn text-white" : "border border-bot-chip-line bg-app-surface text-app-strong",
                    )}
                  >
                    {on && <Image unoptimized src="/icons/check-white-sm.svg" alt="" width={10.33} height={7.92} />}
                    {doc.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <Label htmlFor="bot-role" className="mt-[30px]">
        봇 역할
      </Label>
      <textarea
        id="bot-role"
        value={value.role}
        onChange={(e) => onChange({ role: e.target.value })}
        placeholder="예: 쇼핑몰 상품 안내 봇이야. 손님이 원하는 조건에 맞는 상품을 추천해 줘."
        maxLength={BOT_ROLE_MAX}
        rows={5}
        className="min-h-[167px] rounded-[16px] bg-bot-card px-[21px] py-[19px] text-[15.26px] leading-[1.75] text-app-title outline-none placeholder:text-bot-placeholder focus:ring-[1.5px] focus:ring-app-btn"
      />

      {value.role.length >= BOT_ROLE_MAX && <LimitHint>역할은 {BOT_ROLE_MAX.toLocaleString("ko-KR")}자까지 쓸 수 있어요</LimitHint>}

      <Label className="mt-[30px]">말투와 언어</Label>
      <div className="rounded-[16px] bg-bot-card">
        <div className="px-5 pt-4 pb-3">
          <div role="radiogroup" aria-label="말투" className="flex gap-1 rounded-[9.6px] bg-bot-seg p-[3.2px]">
            {(Object.keys(TONE_LABEL) as BotTone[]).map((tone) => (
              <button
                key={tone}
                type="button"
                role="radio"
                aria-checked={value.tone === tone}
                onClick={() => onChange({ tone })}
                className={cn(
                  "h-[30.5px] flex-1 rounded-[8px] text-[12.04px]",
                  value.tone === tone ? "bg-app-raised font-bold text-app-text" : "text-app-soft-text",
                )}
              >
                {TONE_LABEL[tone]}
              </button>
            ))}
          </div>
        </div>
        <label className="flex h-[52px] items-center justify-between gap-4 border-t border-app-divider px-[21px]">
          <span className="text-[16.06px] font-medium text-app-title">답변 언어</span>
          <select
            value={value.language}
            onChange={(e) => onChange({ language: e.target.value })}
            className="appearance-none bg-transparent text-right text-[15px] text-app-body outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

function Label({ htmlFor, className, children }: { htmlFor?: string; className?: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-[9px] px-[21px] text-[11.24px] text-app-muted", className)}>
      {children}
    </label>
  );
}

function LimitHint({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="mt-2 px-[21px] text-[12px] text-app-muted">
      {children}
    </p>
  );
}

/** 봇이 쓰는 문서 이름들 ("상품 안내 · 상품 목록, 자주 묻는 질문") */
export function botSourceLabel(rag: Rag | undefined, bot: Pick<Bot, "documentIds" | "ragName" | "documentNames">) {
  // 실제 API 봇 목록은 데이터 이름 · 문서 이름을 바로 준다
  if (bot.ragName !== undefined) return `${bot.ragName} · ${(bot.documentNames ?? []).join(", ")}`;
  if (!rag) return "";
  const names = rag.documents.filter((d) => bot.documentIds.includes(d.id)).map((d) => d.name);
  return `${rag.name} · ${names.join(", ")}`;
}
