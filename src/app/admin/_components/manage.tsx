"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Toast } from "@/components/ui/toast";
import type { AdminQuery } from "@/lib/api/admin";
import { apiErrorMessage } from "@/lib/api/client";
import type { AdminPage } from "@/lib/types";

// 관리 화면(사용자 · 봇과 데이터 · 키 · 실패 기록)이 같이 쓰는 틀: 제목, 찾기, 거르기, 목록, 확인 창

const SEARCH_DELAY = 300; // 글자마다 묻지 않고 입력을 멈추면 묻는다

/** 거르기 · 찾기 · 이어 보기를 서버에 물어 목록을 관리한다. initial 은 서버에서 그릴 때 받은 첫 목록(전체) */
export function useManageList<T, F extends string>(
  initial: AdminPage<T>,
  load: (query: AdminQuery<F>) => Promise<AdminPage<T>>,
  allFilter: F,
) {
  const [seen, setSeen] = useState(initial);
  const [page, setPage] = useState(initial);
  const [filter, setFilter] = useState(allFilter);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const latest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // 다른 메뉴에 갔다 오면 화면은 남아 있고 새 목록이 온다: 처음 상태로 맞춘다
  if (seen !== initial) {
    setSeen(initial);
    setPage(initial);
    setFilter(allFilter);
    setQuery("");
  }

  async function fetchPage(next: { filter: F; query: string }, offset = 0) {
    clearTimeout(timer.current);
    const request = ++latest.current;
    setBusy(true);
    try {
      const result = await load({ filter: next.filter, q: next.query.trim(), offset });
      if (request !== latest.current) return; // 늦게 온 이전 결과는 버린다
      setPage((prev) => (offset ? { items: [...prev.items, ...result.items], total: result.total } : result));
    } catch (e) {
      if (request === latest.current) setToast({ message: apiErrorMessage(e, "목록을 불러오지 못했어요. 잠시 뒤 다시 해 주세요."), tone: "error" });
    }
    if (request === latest.current) setBusy(false);
  }

  return {
    ...page,
    filter,
    query,
    busy,
    toast,
    setToast,
    choose(next: F) {
      setFilter(next);
      fetchPage({ filter: next, query });
    },
    search(next: string) {
      setQuery(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => fetchPage({ filter, query: next }), SEARCH_DELAY);
    },
    more: () => fetchPage({ filter, query }, page.items.length),
    reload: () => fetchPage({ filter, query }),
    /** 다시 받지 않고 화면의 한 줄만 바꾼다 */
    update: (match: (row: T) => boolean, patch: Partial<T>) =>
      setPage((prev) => ({ ...prev, items: prev.items.map((row) => (match(row) ? { ...row, ...patch } : row)) })),
  };
}

export interface Confirm {
  title: string;
  description: React.ReactNode;
  label?: React.ReactNode; // 있으면 입력칸을 보여 준다
  mustMatch?: string; // 이 글자와 똑같이 입력해야 누를 수 있다
  maxLength?: number;
  action: string;
  calm?: boolean; // 되돌리는 일이면 빨간 버튼을 쓰지 않는다
  run: (text: string) => Promise<void>;
  done: string; // 끝났을 때 알림
}

export function ManagePage<T, F extends string>({
  title,
  caption,
  searchLabel,
  filters,
  list,
  empty,
  confirm = null,
  onConfirmClose = () => {},
  children,
}: {
  title: string;
  caption: string;
  searchLabel: string;
  filters: { value: F; label: string }[];
  list: ReturnType<typeof useManageList<T, F>>;
  empty: string;
  confirm?: Confirm | null;
  onConfirmClose?: () => void;
  children: (row: T) => React.ReactNode;
}) {
  const { setToast } = list;
  const closeToast = useCallback(() => setToast(null), [setToast]);

  return (
    <div className="mx-auto w-full max-w-[1292px] px-4 pt-10 pb-24 sm:pt-14">
      <Toast message={list.toast?.message ?? null} tone={list.toast?.tone} onClose={closeToast} />
      <h1 className="text-[32px] font-bold tracking-[-0.02em] text-app-title sm:text-[40px]">{title}</h1>
      <p className="mt-3 text-[16px] leading-[1.5] text-app-body">{caption}</p>

      <div className="mt-7 mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={list.query}
          onChange={(e) => list.search(e.target.value)}
          placeholder={searchLabel}
          aria-label={searchLabel}
          className="h-11 max-w-[340px] min-w-0 flex-[1_1_220px] rounded-[10px] bg-app-seg-bg px-4 text-[15px] text-app-text outline-none placeholder:text-app-muted focus-visible:ring-2 focus-visible:ring-app-accent"
        />
        <SegmentedControl aria-label="거르기" options={filters} value={list.filter} onChange={list.choose} className="whitespace-nowrap" />
      </div>

      <div aria-busy={list.busy} className="rounded-[19.16px] bg-bot-card px-4 sm:px-[22px]">
        {list.items.length === 0 ? (
          <p className="py-10 text-[15px] text-app-muted">{empty}</p>
        ) : (
          <ul>{list.items.map(children)}</ul>
        )}
      </div>
      {list.items.length < list.total && (
        <button
          type="button"
          disabled={list.busy}
          onClick={list.more}
          className="mx-auto mt-5 flex h-11 items-center rounded-[10px] bg-app-soft px-5 text-sm font-semibold text-app-title disabled:opacity-50"
        >
          더 보기 ({list.items.length} / {list.total})
        </button>
      )}

      {confirm && (
        <ConfirmModal
          confirm={confirm}
          onClose={onConfirmClose}
          onResult={(error) => {
            setToast(
              error
                ? { message: apiErrorMessage(error, "처리하지 못했어요. 잠시 뒤 다시 해 주세요."), tone: "error" }
                : { message: confirm.done, tone: "success" },
            );
            onConfirmClose();
          }}
        />
      )}
    </div>
  );
}

function ConfirmModal({
  confirm,
  onClose,
  onResult,
}: {
  confirm: Confirm;
  onClose: () => void;
  onResult: (error?: unknown) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const value = text.trim();
  const ready = !confirm.label || (confirm.mustMatch ? value === confirm.mustMatch.trim() : value !== "");

  async function run() {
    setBusy(true);
    try {
      await confirm.run(value);
    } catch (e) {
      return onResult(e);
    }
    onResult();
  }

  return (
    <Modal open onOpenChange={(open) => !open && !busy && onClose()} title={confirm.title} description={confirm.description}>
      {confirm.label && (
        <label className="flex flex-col gap-2 text-sm leading-[1.5] text-app-soft-text">
          <span>{confirm.label}</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={confirm.maxLength}
            autoComplete="off"
            className="h-12 rounded-[10px] border border-app-outline bg-app-surface px-4 text-[15px] text-app-text outline-none focus:border-app-accent"
          />
        </label>
      )}
      <ModalActions>
        <ModalButton variant="secondary" disabled={busy} onClick={onClose}>
          취소
        </ModalButton>
        <ModalButton variant={confirm.calm ? "primary" : "danger"} disabled={busy || !ready} onClick={run}>
          {confirm.action}
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}

export function ManageRow({
  lead,
  name,
  chips,
  meta,
  note,
  right,
}: {
  lead?: React.ReactNode;
  name: React.ReactNode;
  chips?: React.ReactNode;
  meta: React.ReactNode;
  note?: string | null;
  right?: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3.5 border-b border-app-divider py-[18px] last:border-b-0">
      {lead}
      <div className="min-w-0 flex-1 wrap-anywhere">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[16.5px] text-app-text">
          <span>{name}</span>
          {chips}
        </div>
        <p className="mt-1.5 text-sm leading-[1.5] text-app-body">{meta}</p>
        {note && <p className="mt-1 text-sm leading-[1.5] text-app-danger-text">{note}</p>}
      </div>
      {right}
    </li>
  );
}

const CHIP = {
  plain: "bg-app-soft text-app-muted",
  ok: "bg-app-mint-soft text-app-accent",
  bad: "bg-app-danger-soft text-app-danger-text",
  warn: "bg-app-amber-soft text-app-amber",
  done: "bg-app-purple-soft text-app-purple",
} as const;

export function Chip({ tone = "plain", children }: { tone?: keyof typeof CHIP; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-[22px] items-center rounded-full px-2.5 text-[12.5px] font-medium whitespace-nowrap", CHIP[tone])}>
      {children}
    </span>
  );
}

export function RowButton({ red, ...props }: React.ComponentProps<"button"> & { red?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "h-9 shrink-0 rounded-[10px] px-[15px] text-sm font-semibold whitespace-nowrap",
        red ? "bg-app-danger-soft text-app-danger-text" : "bg-app-soft text-app-title",
      )}
      {...props}
    />
  );
}
