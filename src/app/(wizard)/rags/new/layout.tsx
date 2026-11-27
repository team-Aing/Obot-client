import { Wizard } from "@/components/wizard";
import type { RagDraft } from "./draft";

const STEPS = [
  { href: "/rags/new/docs", label: "문서" },
  { href: "/rags/new/embedding", label: "임베딩" },
  { href: "/rags/new/target", label: "PR 대상" },
  { href: "/rags/new/confirm", label: "확인" },
];

const INITIAL: RagDraft = {
  name: "",
  documents: [],
  embeddingModel: "text-embedding-3-small",
  repo: "",
};

export default function NewRagLayout({ children }: { children: React.ReactNode }) {
  return (
    <Wizard title="RAG 만들기" steps={STEPS} cancelHref="/rags" initialDraft={INITIAL}>
      {children}
    </Wizard>
  );
}
