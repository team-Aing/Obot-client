"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useCallback, useState, useSyncExternalStore } from "react";
import { cn } from "cn";
import { Avatar } from "@/components/ui/avatar";
import { ErrorText } from "@/components/ui/error-text";
import { Modal, ModalActions, ModalButton } from "@/components/ui/modal";
import { Toast } from "@/components/ui/toast";
import { ApiError, apiErrorMessage } from "@/lib/api/client";
import { installUrlBackTo } from "@/lib/api/repo";
import { GITHUB_APP_INSTALL_URL, deleteAccount, logout, reissueEmbedToken, updateBotDefaults } from "@/lib/api/user";
import type { BotDefaults, User, UserSettings } from "@/lib/types";

const OPTIONS = {
  embedding: ["OBot", "Voyage", "OpenAI"],
  llm: ["Claude", "GPT", "OBot"],
} as const;

// 같은 값(OBot)이라도 칸마다 보이는 이름이 다르다
const OPTION_LABEL = {
  embedding: { OBot: "OBot 임베딩 (무료)" },
  llm: { OBot: "OBot LLM (무료)" },
} satisfies Record<keyof typeof OPTIONS, Record<string, string>>;

// Figma "설정" 49:1049 · "설정 · 처음" 275:271 · "로그아웃 확인" 189:1829 · "계정 삭제 확인" 189:1920
// GitHub App 설치는 같은 탭에서 하고, 끝나면 GitHub 가 state 경로(설정)로 돌려보낸다
const INSTALL_BACK_TO_SETTINGS = installUrlBackTo(GITHUB_APP_INSTALL_URL, "/settings");

export function SettingsView({ user, settings }: { user: User; settings: UserSettings }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [defaults, setDefaults] = useState(settings.defaults);
  const [tokens, setTokens] = useState(settings.embedTokens);
  const [reissuing, setReissuing] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [toast, setToast] = useState<{ message: string; tone?: "error" } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null); // 열려 있는 확인 창 안에 띄우는 실패 안내
  const dark = mounted && resolvedTheme === "dark";

  async function changeDefault(patch: Partial<BotDefaults>) {
    try {
      setDefaults(await updateBotDefaults({ ...defaults, ...patch }));
    } catch {
      setToast({ message: "기본값을 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.", tone: "error" });
    }
  }

  // 확인 창의 버튼: 실패하면 창을 열어 둔 채 안내하고 다시 누를 수 있게 한다
  // 성공하면 로그아웃 · 계정 삭제는 페이지를 떠나므로 버튼을 막아 둔 채로 둔다 (토큰 재발급은 reissue 가 직접 푼다)
  async function attempt(action: () => Promise<void>, failMessage: string | ((e: unknown) => string)) {
    setBusy(true);
    setModalError(null);
    try {
      await action();
    } catch (e) {
      setModalError(typeof failMessage === "string" ? failMessage : failMessage(e));
      setBusy(false);
    }
  }

  function closeModals() {
    setConfirmLogout(false);
    setReissuing(null);
    setConfirmDelete(false);
    setDeleteText("");
    setModalError(null);
  }

  async function reissue(repo: string) {
    const { token, masked } = await reissueEmbedToken(repo);
    setTokens((prev) => prev.map((t) => (t.repo === repo ? { ...t, masked } : t)));
    await navigator.clipboard?.writeText(`OBOT_EMBED_KEY=${token}`);
    setBusy(false);
    closeModals();
    setToast({ message: "새 토큰을 복사했어요. 내 서비스 .env에 바로 넣어 주세요" });
  }

  // 로그아웃 · 계정 삭제 뒤에는 router.push 대신 페이지를 새로 불러온다 (Next 문서 guides/preserving-ui-state 권장).
  // 브라우저가 로그인 상태 때 받아 둔 화면 이동 결과(예: / → /rags)와 입력값을 기억하고 있어서,
  // 그대로 두면 로그아웃한 뒤에도 로고를 누르면 메인이 아니라 RAG 목록으로 간다.
  async function signOut() {
    await logout();
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- 로그아웃은 일부러 새로 불러온다 (위 주석)
    window.location.href = "/login";
  }

  async function removeAccount() {
    await deleteAccount();
    // 계정은 이미 지워졌으니 세션 정리가 실패해도 처음 화면으로 보낸다
    await logout().catch(() => {});
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- 로그아웃은 일부러 새로 불러온다 (위 주석)
    window.location.href = "/";
  }

  return (
    <div className="mx-auto w-full max-w-[796px] px-4 pt-16 pb-24 leading-[1.2]">
      <Toast message={toast?.message ?? null} tone={toast?.tone} onClose={closeToast} />
      <h1 className="text-[48.28px] font-bold text-app-text">설정</h1>

      <section className="mt-12 flex items-center gap-[19.4px] rounded-[14.5px] bg-app-surface px-[21.7px] py-5">
        <Avatar name={user.name} url={user.avatarUrl} className="size-[62.76px] text-[24.14px]" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[21.73px] font-bold text-app-text">{user.name}</p>
          <p className="mt-[7px] text-[14.48px] text-app-muted">
            {user.githubLogin ? `@${user.githubLogin} · ` : ""}GitHub 로그인
          </p>
        </div>
        <button type="button" onClick={() => setConfirmLogout(true)} className="shrink-0 text-sm font-semibold text-app-accent">
          로그아웃
        </button>
      </section>

      <SectionLabel>GitHub 연결</SectionLabel>
      {settings.github.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center px-[21.7px] pt-[27px] pb-6 text-center">
            <p className="text-lg font-semibold text-app-title">아직 연결한 레포가 없어요</p>
            <p className="mt-2 text-[14.5px] text-app-muted">
              OBot은 로그인할 때 레포에 접근하지 않아요. PR을 받을 레포만 골라서 연결해 주세요.
            </p>
            <a
              href={INSTALL_BACK_TO_SETTINGS}
              className="mt-[15px] flex h-[46px] items-center gap-2 rounded-[10px] bg-app-btn px-[22px] text-[15px] leading-[1.4] font-semibold text-white"
            >
              <Image unoptimized src="/icons/github-white.svg" alt="" width={16} height={16} />
              GitHub에서 레포 연결하기
            </a>
          </div>
        </Card>
      ) : (
      <Card>
        {settings.github.map((account) => (
          <a
            key={account.login}
            href={account.url}
            target="_blank"
            rel="noreferrer"
            className="flex h-[59.1px] items-center justify-between gap-4 border-b border-set-line px-[21.7px]"
          >
            <span className="truncate text-[18.11px] font-medium text-app-title">{account.login}</span>
            <span className="flex shrink-0 items-center gap-2.5 text-[15px] text-app-muted">
              레포 {account.repoCount}개
              <Image unoptimized src="/icons/chevron-right-gray.svg" alt="" width={7.64} height={13.68} />
            </span>
          </a>
        ))}
        <a
          href={INSTALL_BACK_TO_SETTINGS}
          className="flex h-[59.1px] items-center px-[21.7px] text-[18.11px] text-app-purple"
        >
          계정 추가하기
        </a>
      </Card>
      )}
      <Note>어떤 레포에 접근할지는 GitHub App 설정에서 바꿀 수 있어요.</Note>

      <SectionLabel>새 봇 기본값</SectionLabel>
      <Card>
        <SelectRow
          label="임베딩"
          value={defaults.embedding}
          options={OPTIONS.embedding}
          labels={OPTION_LABEL.embedding}
          onChange={(embedding) => changeDefault({ embedding })}
        />
        <SelectRow
          label="답변 LLM"
          value={defaults.llm}
          options={OPTIONS.llm}
          labels={OPTION_LABEL.llm}
          onChange={(llm) => changeDefault({ llm })}
        />
        <label className="flex h-[58.7px] items-center justify-between gap-4 px-[21.7px]">
          <span className="shrink-0 text-base font-medium text-app-title">PR 브랜치 이름</span>
          <input
            value={defaults.branchName}
            onChange={(e) => setDefaults((d) => ({ ...d, branchName: e.target.value }))}
            onBlur={() => changeDefault({ branchName: defaults.branchName.trim() || "obot/setup" })}
            className="min-w-0 flex-1 bg-transparent text-right text-[15px] text-app-body outline-none"
          />
        </label>
      </Card>

      <SectionLabel>OBot 임베딩 토큰</SectionLabel>
      {tokens.length === 0 ? (
        <>
          <Card>
            <div className="flex min-h-[67.6px] flex-col justify-center px-[21.7px] py-3">
              <p className="text-[18.11px] text-app-title">아직 발급한 토큰이 없어요</p>
              <p className="mt-[2px] text-[13.28px] text-app-muted">OBot 임베딩으로 데이터를 만들면 여기에 생겨요.</p>
            </div>
          </Card>
          <p className="mt-[7px] px-[21.7px] text-[13.28px] font-medium text-app-muted">
            OBot 임베딩을 쓰는 봇의 .env에 넣는 토큰이에요.
          </p>
        </>
      ) : (
        <>
          <Card>
            {tokens.map((t) => (
              <div key={t.repo} className="flex min-h-[67.6px] items-center gap-4 border-b border-set-line px-[21.7px] py-3 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[18.11px] font-medium text-app-title">{t.repo}</p>
                  <p className="mt-[2px] text-[13.28px] text-app-muted">{t.masked}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReissuing(t.repo)}
                  className="h-[36.21px] shrink-0 rounded-full bg-app-mint-soft px-[18px] text-[15.69px] font-semibold text-app-accent"
                >
                  다시 발급
                </button>
              </div>
            ))}
          </Card>
          <p className="mt-[7px] px-[21.7px] text-[13.28px] font-medium text-app-muted">
            OBot 임베딩을 쓰는 봇의 .env에 넣는 토큰이에요. 다시 발급하면 이전 토큰은 바로 멈춰요.
          </p>
        </>
      )}

      <p className="mt-[18px] mb-[11px] px-[21.7px] text-[13.28px] text-set-label">화면 모드</p>
      <Card>
        <div className="flex h-[67.6px] items-center justify-between px-[21.7px]">
          <span className="text-base text-app-text">다크모드</span>
          <button
            type="button"
            role="switch"
            aria-checked={dark}
            aria-label="다크모드"
            disabled={!mounted}
            onClick={() => setTheme(dark ? "light" : "dark")}
            className={cn("relative h-[33.8px] w-[57.94px] rounded-full transition-colors", dark ? "bg-app-btn" : "bg-set-toggle")}
          >
            <span
              className={cn(
                "absolute top-[1.92px] size-[29.96px] rounded-full border border-set-knob-line bg-app-knob transition-[left]",
                dark ? "left-[26px]" : "left-[1.92px]",
              )}
            />
          </button>
        </div>
      </Card>

      <button
        type="button"
        onClick={() => setConfirmDelete(true)}
        className="mt-[94px] h-[56.73px] w-full rounded-[10px] bg-set-danger-bg text-[18.11px] text-app-danger"
      >
        OBot 계정 삭제
      </button>

      <Modal
        open={confirmLogout}
        onOpenChange={(open) => (open ? setConfirmLogout(true) : closeModals())}
        title="로그아웃할까요?"
        description={
          <>
            만든 데이터와 봇은 그대로 남아요.
            <br />
            다시 GitHub로 로그인하면 이어서 쓸 수 있어요.
          </>
        }
      >
        {modalError && <ErrorText>{modalError}</ErrorText>}
        <ModalActions>
          <ModalButton variant="secondary" onClick={closeModals}>
            취소
          </ModalButton>
          <ModalButton disabled={busy} onClick={() => attempt(signOut, "로그아웃하지 못했어요. 잠시 뒤 다시 해 주세요.")}>
            로그아웃
          </ModalButton>
        </ModalActions>
      </Modal>

      <Modal
        open={reissuing !== null}
        onOpenChange={(open) => !open && closeModals()}
        title="토큰을 다시 발급할까요?"
        description={
          <>
            {reissuing}에서 쓰는 지금 토큰은 바로 멈춰요.
            <br />새 토큰은 발급하자마자 복사해 드려요.
          </>
        }
      >
        {modalError && <ErrorText>{modalError}</ErrorText>}
        <ModalActions>
          <ModalButton variant="secondary" onClick={closeModals}>
            취소
          </ModalButton>
          <ModalButton
            variant="danger"
            disabled={busy}
            onClick={() =>
              reissuing && attempt(() => reissue(reissuing), "토큰을 발급하지 못했어요. 지금 토큰은 그대로예요.")
            }
          >
            다시 발급하기
          </ModalButton>
        </ModalActions>
      </Modal>

      <Modal
        open={confirmDelete}
        onOpenChange={(open) => (open ? setConfirmDelete(true) : closeModals())}
        title="OBot 계정을 삭제할까요?"
        description="삭제하면 되돌릴 수 없어요. 아래 내용이 모두 사라져요."
        icon={
          <span className="flex size-12 items-center justify-center rounded-full bg-app-danger-soft">
            <Image unoptimized src="/icons/trash-red-lg.svg" alt="" width={20} height={22} />
          </span>
        }
      >
        <ul className="flex flex-col gap-2.5 rounded-[12px] bg-set-summary px-[18px] py-4 text-sm leading-[1.4] text-app-strong">
          {[
            `데이터 ${settings.counts.rags}개와 문서 ${settings.counts.documents}개`,
            `봇 ${settings.counts.bots}개`,
            "OBot 임베딩 · LLM 키 · 이 키를 쓰는 봇은 바로 멈춰요",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <span className="flex size-3.5 shrink-0 items-center justify-center">
                <Image unoptimized src="/icons/x-red-sm.svg" alt="" width={8.52} height={8.52} />
              </span>
              {item}
            </li>
          ))}
          <li aria-hidden className="h-px bg-set-summary-line" />
          <li className="flex items-center gap-2.5">
            <span className="flex size-3.5 shrink-0 items-center justify-center">
              <Image unoptimized src="/icons/check-green-xs.svg" alt="" width={10.85} height={7.93} />
            </span>
            이미 레포에 머지된 PR과 코드는 그대로 남아요
          </li>
        </ul>
        <label className="flex flex-col gap-2">
          <span className="text-[13px] leading-[1.4] text-app-muted">계속하려면 ‘삭제’라고 입력해 주세요</span>
          <input
            value={deleteText}
            onChange={(e) => setDeleteText(e.target.value)}
            className="h-12 rounded-[10px] border-[1.5px] border-app-btn bg-app-surface px-4 text-[15px] leading-[1.4] text-app-text outline-none"
          />
        </label>
        {modalError && <ErrorText>{modalError}</ErrorText>}
        <ModalActions>
          <ModalButton variant="secondary" onClick={closeModals}>
            취소
          </ModalButton>
          <ModalButton
            className="bg-set-danger-btn text-white"
            disabled={busy || deleteText.trim() !== "삭제"}
            onClick={() => attempt(removeAccount, deleteFailMessage)}
          >
            계정 삭제
          </ModalButton>
        </ModalActions>
      </Modal>
    </div>
  );
}

// PR 을 만드는 중이면 서버가 409 와 이유를 준다. 그 밖의 에러 문구는 사용자용이 아닐 수 있어 기본 문구를 쓴다
function deleteFailMessage(e: unknown) {
  const fallback = "계정을 삭제하지 못했어요. 잠시 뒤 다시 해 주세요.";
  return e instanceof ApiError && e.status === 409 ? apiErrorMessage(e, fallback) : fallback;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mt-[42px] mb-[11px] px-[21.7px] text-[13.28px] text-set-label">{children}</p>;
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="overflow-hidden rounded-[14.5px] bg-app-surface">{children}</div>;
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 px-[21.7px] text-[13.28px] text-app-muted">{children}</p>;
}

function SelectRow<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  labels: Partial<Record<string, string>>;
  onChange: (value: T) => void;
}) {
  return (
    <label className="flex h-[58.7px] items-center justify-between gap-4 border-b border-set-line px-[21.7px]">
      <span className="text-base font-medium text-app-title">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="appearance-none bg-transparent text-right text-[15px] text-app-body outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {labels[o] ?? o}
          </option>
        ))}
      </select>
    </label>
  );
}
