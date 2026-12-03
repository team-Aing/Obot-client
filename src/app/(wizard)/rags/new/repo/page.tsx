import { getRepos } from "@/lib/api/repo";
import { RepoStep } from "./_components/repo-step";

// Figma "레포선택" · "FastAPI 앱이 없는 레포 골랐을 때" · "연결한 레포가 없을 때"
export default async function RagRepoStep() {
  const repos = await getRepos();
  return <RepoStep repos={repos} />;
}
