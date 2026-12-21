import { mockRepoBranches, mockRepos } from "../mocks";
import type { Repo } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch, apiFetchOrNull, apiUrl } from "./client";

// 명세서 응답 (camelCase 로 바꾼 뒤)
interface RawRepo {
  fullName: string;
  defaultBranch: string;
  private: boolean;
  language: string | null;
  fastapiApp: string | null;
  pushedAt: string;
  recentlyUsed: boolean;
}

/** GitHub App 설치 페이지 (레포 연결). 서버가 install_url 을 주면 그 값을 쓴다 */
export const GITHUB_APP_INSTALL_URL = `https://github.com/apps/${process.env.NEXT_PUBLIC_GITHUB_APP_NAME || "obot-bot"}/installations/new`;

/** 설치 링크에 돌아올 화면을 붙인다. GitHub 가 Setup URL 로 state 를 돌려주면 서버가 그 화면으로 보낸다 */
export function installUrlBackTo(installUrl: string, path: string) {
  const url = new URL(installUrl);
  url.searchParams.set("state", path);
  return url.toString();
}

export interface RepoList {
  repos: Repo[];
  installUrl: string;
  /** GitHub 계정을 아직 연결하지 않았으면(DataGSM 로그인만 한 경우 등) 연결 주소. 연결했으면 없음 */
  connectUrl?: string;
}

// 명세서 F-06: github_connected 가 false 면 connect_url 로 GitHub 계정부터 연결한다
interface RawRepoList {
  repos: RawRepo[];
  installUrl?: string;
  githubConnected?: boolean;
  connectUrl?: string;
}

// GitHub App 에 연결한 내 레포 (최근 사용 먼저)
export async function getRepos(): Promise<RepoList> {
  if (USE_MOCK) return { repos: MOCK_SAMPLE ? mockRepos : [], installUrl: GITHUB_APP_INSTALL_URL };
  const [raw, ragList] = await Promise.all([
    apiFetch<RawRepoList>("/github/repos"),
    // 이미 쓰는 레포 표시는 보조 정보: 실패해도 레포 목록은 보여 준다
    apiFetchOrNull<{ rags: { ragId: string; name: string; repo?: string | null }[] }>("/rags").catch(() => null),
  ]);
  const usedBy = new Map((ragList?.rags ?? []).flatMap((g) => (g.repo ? [[g.repo, { ragId: g.ragId, name: g.name }] as const] : [])));
  return {
    repos: raw.repos.map((r) => ({
      ...(usedBy.has(r.fullName) ? { usedBy: usedBy.get(r.fullName) } : {}),
      fullName: r.fullName,
      language: r.language ?? "",
      hasApp: r.fastapiApp !== null, // null 이면 FastAPI 앱을 못 찾음
      ...(r.fastapiApp ? { appPath: r.fastapiApp } : {}),
      isPrivate: r.private,
      pushedAt: r.pushedAt,
      defaultBranch: r.defaultBranch,
      ...(r.recentlyUsed ? { lastUsed: true } : {}),
    })),
    installUrl: raw.installUrl || GITHUB_APP_INSTALL_URL,
    // 연결하고 이 단계로 돌아오게 한다 (connect_url 은 API 기준 경로)
    ...(raw.githubConnected === false && raw.connectUrl
      ? { connectUrl: `${apiUrl(raw.connectUrl)}?next=${encodeURIComponent("/bots/new/repo")}` }
      : {}),
  };
}

/** 레포의 브랜치 목록 (명세서: GET /github/repos/{owner}/{repo}/branches) */
export async function getBranches(repo: string): Promise<string[]> {
  if (USE_MOCK) return mockRepoBranches[repo] ?? [];
  const { branches } = await apiFetch<{ branches: string[] }>(`/github/repos/${repo}/branches`);
  return branches;
}

/** OBot 이 만들 브랜치 이름이 비어 있는지: 브랜치 목록에 없으면 쓸 수 있다 */
export async function isBranchAvailable(repo: string, branch: string): Promise<boolean> {
  return !(await getBranches(repo)).includes(branch);
}

/** 브랜치 이름 검사 (명세서 F-06: OBot 브랜치는 obot/ 로 시작하고 PR 받을 브랜치와 달라야 한다). 문제가 없으면 null */
export function branchProblem(base: string, head: string): string | null {
  const b = base.trim();
  const h = head.trim();
  if (!b || !h) return "브랜치 이름을 넣어 주세요";
  if (GIT_REF_BAD.test(b)) return `"${b}"은(는) 브랜치 이름으로 쓸 수 없어요`;
  if (!OBOT_BRANCH.test(h)) return "OBot이 만들 브랜치는 obot/ 다음에 영문 소문자 · 숫자 · - 만 쓸 수 있어요";
  if (h === b) return "OBot이 만들 브랜치는 PR을 받을 브랜치와 달라야 해요";
  return null;
}

// 백엔드(Obot-Server app/routers/rags.py)의 BRANCH_RE · GIT_REF_BAD 와 같은 규칙: 어긋나면 저장할 때 422 가 난다
const OBOT_BRANCH = /^obot\/[a-z0-9]+(-[a-z0-9]+)*$/;
const GIT_REF_BAD = /\.\.|@\{|\/\/|\/\.|\.lock$|[./]$|^[-/.]|[\x00-\x20\x7f~^:?*[\\]/;
