import { Wizard } from "@/components/wizard";
import type { RagDraft } from "./draft";

const STEPS = [
  { href: "/rags/new/embedding", label: "임베딩" },
  { href: "/rags/new/docs", label: "문서 업로드" },
  { href: "/rags/new/repo", label: "레포 선택" },
  { href: "/rags/new/confirm", label: "PR 생성" },
];

const INITIAL: RagDraft = {
  embedding: "obot",
  provider: "voyage",
  model: "voyage-3",
  name: "",
  documents: [],
  repo: "",
  baseBranch: "main",
  newBranch: "",
  newBranchEdited: false,
  autoRouter: true,
};

// Figma "임베딩 → 문서 업로드 → 레포선택 → pr생성"
export default function NewRagLayout({ children }: { children: React.ReactNode }) {
  return (
    <Wizard title="RAG 만들기" steps={STEPS} cancelHref="/rags" initialDraft={INITIAL} autoNext={false}>
      {children}
    </Wizard>
  );
}
