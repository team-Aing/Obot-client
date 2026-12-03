import { mockRepoBranches, mockRepos } from "../mocks";
import type { Repo } from "../types";
import { MOCK_NEW_USER, USE_MOCK, apiFetch } from "./client";

// GitHub App 에 연결한 내 레포 (최근 푸시 순)
export async function getRepos(): Promise<Repo[]> {
  if (USE_MOCK) return MOCK_NEW_USER ? [] : mockRepos;
  return apiFetch<Repo[]>("/github/repos");
}

export async function isBranchAvailable(repo: string, branch: string): Promise<boolean> {
  if (USE_MOCK) return !(mockRepoBranches[repo] ?? []).includes(branch);
  const { available } = await apiFetch<{ available: boolean }>(
    `/github/repos/${repo}/branches/check?name=${encodeURIComponent(branch)}`,
  );
  return available;
}

/** GitHub App 설치 페이지 (레포 연결) */
export const GITHUB_APP_INSTALL_URL = "https://github.com/apps/obot/installations/new";
