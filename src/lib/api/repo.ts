import { mockRepoBranches, mockRepos } from "../mocks";
import type { Repo } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch } from "./client";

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

// GitHub App 에 연결한 내 레포 (최근 사용 먼저)
export async function getRepos(): Promise<Repo[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockRepos : [];
  const { repos } = await apiFetch<{ repos: RawRepo[] }>("/github/repos");
  return repos.map((r) => ({
    fullName: r.fullName,
    language: r.language ?? "",
    hasApp: r.fastapiApp !== null, // null 이면 FastAPI 앱을 못 찾음
    pushedAt: r.pushedAt,
    defaultBranch: r.defaultBranch,
    ...(r.recentlyUsed ? { lastUsed: true } : {}),
  }));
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

/** GitHub App 설치 페이지 (레포 연결) */
export const GITHUB_APP_INSTALL_URL = "https://github.com/apps/obot/installations/new";
