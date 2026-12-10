import { mockRepoBranches, mockRepos } from "../mocks";
import type { Repo } from "../types";
import { MOCK_SAMPLE, USE_MOCK, apiFetch } from "./client";

// GitHub App 에 연결한 내 레포 (최근 푸시 순)
export async function getRepos(): Promise<Repo[]> {
  if (USE_MOCK) return MOCK_SAMPLE ? mockRepos : [];
  const { repos } = await apiFetch<{ repos: Repo[] }>("/github/repos");
  return repos;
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
