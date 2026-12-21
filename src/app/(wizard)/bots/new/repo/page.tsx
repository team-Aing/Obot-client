import { getRepos } from "@/lib/api/repo";
import { RepoStep } from "./_components/repo-step";

// 위저드는 저장해 둔 입력값을 읽은 뒤에 단계 화면을 그려서(서버에서는 비어 있음) instant navigation 검사에서 뺀다
export const instant = false;

// Figma "레포선택" · "FastAPI 앱이 없는 레포 골랐을 때" · "연결한 레포가 없을 때"
// · "레포 연결하고 돌아왔을 때" · "이미 연결한 레포가 있을 때 (다시 방문)"
// GitHub App 설치를 마치면 GitHub 이 ?setup_action=install (레포 추가는 update) 를 붙여 돌려보낸다
export default async function BotRepoStep({ searchParams }: PageProps<"/bots/new/repo">) {
  const [{ repos, installUrl, connectUrl }, { setup_action }] = await Promise.all([getRepos(), searchParams]);
  return (
    <RepoStep
      repos={repos}
      installUrl={installUrl}
      connectUrl={connectUrl}
      justConnected={setup_action === "install" || setup_action === "update"}
    />
  );
}
