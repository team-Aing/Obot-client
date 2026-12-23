"use client";

import { Check, Plus } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cn } from "cn";
import { DeleteRagModal } from "@/components/delete-rag-modal";
import { WizardHeading, useWizardDraft } from "@/components/wizard";
import { ErrorText } from "@/components/ui/error-text";
import { ApiError } from "@/lib/api/client";
import { setRagTarget } from "@/lib/api/rag";
import { GITHUB_APP_INSTALL_URL, branchProblem, getBranches, installUrlBackTo } from "@/lib/api/repo";
import { TimeAgo } from "@/components/time-ago";
import { Toast } from "@/components/ui/toast";
import { branchNameFor } from "@/lib/text";
import type { Repo } from "@/lib/types";
import type { BotDraft } from "../../draft";

const DEFAULT_APP_PATH = "app/main.py";
const REPO_STEP = "/bots/new/repo";
// 서버(Obot-Server app/pipeline/files.py)가 PR 에 넣는 줄과 같아야 한다
const ROUTER_LINES = ["+ from obot_rag.router import router as obot_router", "+ app.include_router(obot_router)"];

// justConnected: GitHub App 설치 후 ?setup_action=install|update 로 돌아온 경우
// connectUrl: GitHub 계정을 아직 연결하지 않은 사용자(DataGSM 로그인만)에게 보여 줄 연결 주소
export function RepoStep({
  repos,
  installUrl = GITHUB_APP_INSTALL_URL,
  connectUrl,
  justConnected = false,
}: {
  repos: Repo[];
  installUrl?: string;
  connectUrl?: string;
  justConnected?: boolean;
}) {
  const router = useRouter();
  const { draft, setDraft } = useWizardDraft<BotDraft>();
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(
    justConnected ? `GitHub 레포 ${repos.length}개가 연결됐어요. PR 받을 레포를 골라 주세요` : null,
  );
  const closeToast = useCallback(() => setToast(null), []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emptyRepo, setEmptyRepo] = useState<string | null>(null); // 커밋이 없다고 확인한 레포
  const recent = justConnected ? undefined : repos.find((r) => r.lastUsed);

  const selected = repos.find((r) => r.fullName === draft.repo);
  const appPath = selected?.appPath ?? DEFAULT_APP_PATH;
  const takenBy = selected?.usedBy && selected.usedBy.ragId !== draft.ragId ? selected.usedBy : null;
  const [freeing, setFreeing] = useState(false); // 이 레포를 잡고 있는 내 데이터를 지우는 확인 창
  const branchError = selected ? branchProblem(draft.baseBranch, draft.newBranch) : null;
  const isEmpty = Boolean(selected) && emptyRepo === selected?.fullName;
  const shown = repos.filter((r) => r.fullName.toLowerCase().includes(query.trim().toLowerCase()));

  // RAG 이름으로 브랜치 이름 채우기 (직접 고치기 전까지)
  useEffect(() => {
    if (!draft.newBranchEdited) setDraft({ newBranch: branchNameFor(draft.name) });
  }, [draft.name, draft.newBranchEdited, setDraft]);

  // PR 대상 저장 (명세서 RAG 만들기 ③). 쓰기 권한이 없는 레포면 403
  async function next() {
    setSaving(true);
    setError(null);
    try {
      if (!draft.ragId) throw new Error("문서 단계에서 문서를 다시 올려 주세요");
      await setRagTarget(draft.ragId, {
        repo: draft.repo,
        baseBranch: draft.baseBranch.trim(),
        headBranch: draft.newBranch.trim(),
        autoRouter: draft.autoRouter,
      });
      router.push("/bots/new/confirm");
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 403
          ? "이 레포에 쓸 권한이 없어요. GitHub App 권한을 확인하거나 다른 레포를 골라 주세요"
          : e instanceof Error && e.message
            ? e.message
            : "PR 대상을 저장하지 못했어요. 다시 눌러 주세요",
      );
    } finally {
      setSaving(false);
    }
  }

  function choose(repo: Repo) {
    setDraft({
      repo: repo.fullName,
      baseBranch: repo.defaultBranch,
      autoRouter: repo.hasApp,
      repoPrivate: repo.isPrivate,
      confirmedPublic: false,
    });
  }

  // 앱을 못 찾은 레포가 아예 빈 레포인지: 커밋이 없으면 브랜치도 없어서 PR 을 받을 수 없다.
  // GitHub 에서 첫 커밋을 만들고 이 탭으로 돌아오면 다시 확인한다. 확인하지 못하면 막지 않는다
  const checkRepo = selected && !selected.hasApp ? selected.fullName : null;
  useEffect(() => {
    if (!checkRepo) return;
    let stale = false;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      getBranches(checkRepo).then(
        (branches) => !stale && setEmptyRepo(branches.length === 0 ? checkRepo : null),
        () => {},
      );
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => {
      stale = true;
      document.removeEventListener("visibilitychange", check);
    };
  }, [checkRepo]);

  // 아직 레포가 없으면: 다른 탭에서 GitHub App 을 설치하고 이 탭으로 돌아왔을 때 목록을 다시 불러온다
  useEffect(() => {
    if (repos.length > 0 || connectUrl) return;
    const reload = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [repos.length, connectUrl, router]);

  // 연결하고 돌아온 표시는 주소에서 지운다 (새로고침해도 알림이 다시 뜨지 않게)
  useEffect(() => {
    if (justConnected) router.replace("/bots/new/repo", { scroll: false });
  }, [justConnected, router]);

  return (
    <div className="mx-auto max-w-[642.4px] pt-7">
      <Toast message={toast} onClose={closeToast} />
      <DeleteRagModal
        rag={freeing && takenBy ? { id: takenBy.ragId, name: takenBy.name } : null}
        onCancel={() => setFreeing(false)}
        onDeleted={() => {
          setFreeing(false);
          setToast("데이터를 삭제했어요. 이제 이 레포를 쓸 수 있어요");
          router.refresh();
        }}
      />
      <WizardHeading title="어디로 PR을 보낼까요?">내 GitHub 레포와 PR을 받을 브랜치를 골라요.</WizardHeading>

      {connectUrl ? (
        <ConnectGithub href={connectUrl} />
      ) : repos.length === 0 ? (
        <section className="mt-[60px] flex flex-col items-center gap-[18px] rounded-[16px] bg-app-surface px-8 pt-10 pb-9 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-inverse">
            <Image unoptimized src="/icons/github-lg-white.svg" alt="" width={28} height={28} />
          </span>
          <div className="flex flex-col gap-2">
            <h2 className="text-[19px] leading-[1.4] font-bold tracking-[-0.19px] text-app-text">
              아직 연결한 레포가 없어요
            </h2>
            <p className="text-sm leading-[1.6] text-app-muted">
              OBot은 로그인할 때 레포에 접근하지 않아요.
              <br />
              PR을 받을 레포만 골라서 GitHub App에 연결해 주세요.
            </p>
          </div>
          {/* 같은 탭으로 간다: 입력값은 탭마다 저장돼서(sessionStorage) 새 탭이면 잃는다. state 는 GitHub 가 Setup URL 로 돌려준다 */}
          <a
            href={installUrlBackTo(installUrl, REPO_STEP)}
            className="flex h-[46px] items-center gap-2 rounded-[10px] bg-app-btn px-[22px] text-[15px] leading-[1.4] font-semibold text-white"
          >
            <Image unoptimized src="/icons/github-white.svg" alt="" width={16} height={16} />
            GitHub에서 레포 연결하기
          </a>
          <p className="text-[13px] leading-[1.4] text-app-faint">연결을 마치면 이 단계로 돌아와서 목록이 바로 보여요</p>
        </section>
      ) : (
        <>
          <label className="mt-[40.7px] flex h-11 items-center gap-[12.6px] rounded-[10.56px] bg-app-search-bg px-4">
            <Image unoptimized src="/icons/search.svg" alt="" width={13.04} height={13.04} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="검색"
              aria-label="레포 검색"
              className="min-w-0 flex-1 bg-transparent text-[15.84px] text-app-text outline-none placeholder:text-app-faint"
            />
          </label>

          <SectionLabel>내 레포 · 하나를 눌러 골라 주세요</SectionLabel>
          <ul role="radiogroup" aria-label="내 레포" className="overflow-hidden rounded-[12.32px] bg-app-surface">
            {shown.map((repo) => (
              <li key={repo.fullName} className="border-b-[0.88px] border-app-list-line last:border-b-0">
                <button
                  type="button"
                  role="radio"
                  aria-checked={repo.fullName === draft.repo}
                  onClick={() => choose(repo)}
                  className={cn(
                    "flex min-h-[63.4px] w-full items-center gap-3.5 px-5 py-2 text-left transition-colors",
                    repo.fullName === draft.repo ? "bg-app-search-bg/60" : "hover:bg-app-search-bg/60",
                  )}
                >
                  <PickMark on={repo.fullName === draft.repo} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15.84px] text-app-text">{repo.fullName}</span>
                      {repo === recent && (
                        <span className="shrink-0 rounded-[5px] bg-app-chip-green px-[7px] py-[3px] text-[10.5px] font-bold text-app-green">
                          최근 사용
                        </span>
                      )}
                    </span>
                    <span className="mt-[3.8px] block text-[12.32px] text-app-muted">
                      {[repo.language, repo.hasApp && "FastAPI 앱 찾음"].filter(Boolean).map((info) => `${info} · `)}
                      <TimeAgo date={repo.pushedAt} /> 푸시
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="px-5 py-5 text-[13px] text-app-muted">찾는 레포가 없어요</li>}
          </ul>
          {/* 이미 연결한 레포가 있어도 GitHub 에서 더 고를 수 있게 한다 (레포 하나에는 데이터 하나라 새 봇에는 다른 레포가 필요하다) */}
          <a
            href={installUrlBackTo(installUrl, REPO_STEP)}
            className="mt-2.5 flex h-12 items-center justify-center gap-2 rounded-[12.32px] bg-app-mint-btn text-[15px] font-semibold text-app-mint-ink"
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden />
            다른 레포 연결하기
          </a>

          {selected && !selected.hasApp && (
            <div className="mt-3.5 flex gap-2.5 rounded-[12px] bg-app-amber-soft py-3.5 pr-[18px] pl-4">
              <Image
                unoptimized
                src="/icons/alert-amber.svg"
                alt=""
                width={16.51}
                height={15.01}
                className="mt-[1px] h-[15px] w-[16.5px] shrink-0"
              />
              <div className="flex flex-col gap-1">
                <p className="text-sm leading-[1.4] font-semibold text-app-amber-title">
                  {isEmpty ? "아직 커밋이 없는 빈 레포예요" : "이 레포에서 FastAPI 앱을 찾지 못했어요"}
                </p>
                <p className="text-[13px] leading-[1.55] text-app-amber-body">
                  {isEmpty
                    ? "빈 레포에는 PR을 보낼 수 없어요. GitHub에서 README 같은 파일을 하나 올린 뒤 돌아오거나, 다른 레포를 골라 주세요."
                    : "PR은 그대로 만들 수 있어요. 다만 챗봇 라우터는 자동으로 넣을 수 없어서, 머지한 뒤 아래 두 줄을 앱 파일에 직접 넣어야 해요."}
                </p>
              </div>
            </div>
          )}

          {takenBy && (
            <div className="mt-3 px-5">
              <ErrorText>
                이 레포는 이미 “{takenBy.name}” 데이터가 쓰고 있어요. 다른 레포를 고르거나, 더 쓰지 않는 데이터면 삭제하고 이 레포를 다시 쓸 수 있어요.
              </ErrorText>
              <button
                type="button"
                onClick={() => setFreeing(true)}
                className="mt-2 text-[13px] font-semibold text-app-danger underline"
              >
                “{takenBy.name}” 데이터 삭제하기
              </button>
            </div>
          )}

          <SectionLabel>브랜치</SectionLabel>
          <div className="rounded-[12.32px] bg-app-surface">
            <BranchRow
              label="PR을 받을 브랜치"
              value={draft.baseBranch}
              onChange={(baseBranch) => setDraft({ baseBranch })}
            />
            <BranchRow
              label="OBot이 만들 브랜치"
              value={draft.newBranch}
              onChange={(newBranch) => setDraft({ newBranch, newBranchEdited: true })}
            />
          </div>
          {branchError && <ErrorText className="mt-2 px-5">{branchError}</ErrorText>}
          <p className="mt-2 px-5 text-[12px] text-app-muted">
            OBot은 새 브랜치를 만들어 그 브랜치에서 PR을 열어요. {draft.baseBranch || "PR을 받을 브랜치"}는 직접 바꾸지 않아요.
          </p>

          <SectionLabel>앱 연결</SectionLabel>
          <div className="rounded-[12.32px] bg-app-surface px-5 pt-3 pb-[18.5px]">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15.84px] text-app-text">챗봇 라우터 자동 연결</p>
                <p className="mt-[3px] text-[12.32px] text-app-muted">
                  {selected && !selected.hasApp
                    ? "FastAPI 앱을 찾지 못해서 자동으로 넣을 수 없어요"
                    : `PR에서 ${appPath}에 두 줄을 넣어 드려요`}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.autoRouter}
                aria-label="챗봇 라우터 자동 연결"
                disabled={selected ? !selected.hasApp : false}
                onClick={() => setDraft({ autoRouter: !draft.autoRouter })}
                className={cn(
                  "relative h-[30.8px] w-[51.04px] shrink-0 rounded-full transition-colors disabled:opacity-50",
                  draft.autoRouter ? "bg-app-toggle-on" : "bg-app-todo",
                )}
              >
                <span
                  className={cn(
                    "absolute top-[2.64px] size-[25.52px] rounded-full bg-app-knob transition-[left]",
                    draft.autoRouter ? "left-[22.88px]" : "left-[2.64px]",
                  )}
                />
              </button>
            </div>
            <div className="mt-3.5 flex flex-col gap-[6.6px] rounded-[8.8px] bg-app-search-bg px-[15.8px] py-[16.8px] text-[13.2px] text-app-title">
              {[`# ${appPath}`, ...ROUTER_LINES].map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
          <p className="mt-[9.6px] px-5 text-[12.32px] text-app-body">
            내 코드에서 바뀌는 건 이 두 줄과 의존성 추가뿐이에요.
          </p>
        </>
      )}

      <div className="mt-11 flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={!selected || branchError !== null || takenBy !== null || isEmpty || saving}
          onClick={next}
          className="h-[47.52px] w-[220px] rounded-[10.56px] bg-app-btn text-[15.84px] font-semibold text-white disabled:bg-app-disabled disabled:text-app-disabled-text"
        >
          계속
        </button>
        {repos.length > 0 && !connectUrl && !selected && (
          <p className="text-[13px] text-app-faint">PR 받을 레포를 먼저 골라 주세요</p>
        )}
        {error && <ErrorText>{error}</ErrorText>}
      </div>
    </div>
  );
}

// DataGSM 으로만 로그인했거나 GitHub 토큰이 끊긴 경우: GitHub 계정부터 연결해야 레포를 고를 수 있다
function ConnectGithub({ href }: { href: string }) {
  return (
    <section className="mt-[60px] flex flex-col items-center gap-[18px] rounded-[16px] bg-app-surface px-8 pt-10 pb-9 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-inverse">
        <Image unoptimized src="/icons/github-lg-white.svg" alt="" width={28} height={28} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-[19px] leading-[1.4] font-bold tracking-[-0.19px] text-app-text">
          GitHub 계정을 먼저 연결해 주세요
        </h2>
        <p className="text-sm leading-[1.6] break-keep text-app-muted">
          PR을 받을 레포를 고르려면 GitHub 계정이 필요해요. 연결하면 이 단계로 돌아와요.
        </p>
      </div>
      <a
        href={href}
        className="flex h-[46px] items-center gap-2 rounded-[10px] bg-app-btn px-[22px] text-[15px] leading-[1.4] font-semibold text-white"
      >
        <Image unoptimized src="/icons/github-white.svg" alt="" width={16} height={16} />
        GitHub 계정 연결하기
      </a>
    </section>
  );
}

// 누르면 고를 수 있다는 표시: 고르기 전에는 빈 동그라미, 고르면 초록 체크
function PickMark({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      data-testid="pick-mark"
      className={cn(
        "flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
        on ? "border-app-accent bg-app-accent text-app-surface" : "border-app-faint",
      )}
    >
      {on && <Check size={14} strokeWidth={3} />}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mt-7 mb-2.5 px-5 text-[12.32px] text-app-muted">{children}</p>;
}

function BranchRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex h-[51.9px] items-center gap-4 border-b-[0.88px] border-app-list-line px-5 last:border-b-0">
      <span className="shrink-0 text-[15.84px] text-app-text">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-right text-[14.96px] text-app-body outline-none"
      />
    </label>
  );
}
