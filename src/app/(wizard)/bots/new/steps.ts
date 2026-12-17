import type { WizardStep } from "@/components/wizard";

// 봇 만들기 단계 순서. 임베딩은 문서보다 먼저 골라야 올린 문서를 한 번에 그 방식으로 색인한다. 각 단계의 "다음" 버튼도 이 목록을 따른다
// 6단계 모두 같은 틀(Wizard variant="bot")로 그린다
export const BOT_WIZARD_STEPS: WizardStep[] = [
  { href: "/bots/new/input", label: "입력" },
  { href: "/bots/new/prompt", label: "다듬기" },
  { href: "/bots/new/embedding", label: "임베딩" },
  { href: "/bots/new/docs", label: "문서 업로드" },
  { href: "/bots/new/repo", label: "레포 선택" },
  { href: "/bots/new/confirm", label: "PR 생성" },
];
