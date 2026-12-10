import type { WizardStep } from "@/components/wizard";

// 봇 만들기 단계 순서. 각 단계의 "다음" 버튼도 이 목록을 따른다
// 입력 · 다듬기는 Figma 봇 화면 틀(보라색 뒤로·취소), 데이터 단계는 원래 데이터 만들기 틀(회색 뒤로·취소) 그대로
export const BOT_WIZARD_STEPS: WizardStep[] = [
  { href: "/bots/new/input", label: "입력", variant: "bot" },
  { href: "/bots/new/prompt", label: "다듬기", variant: "bot" },
  { href: "/bots/new/docs", label: "문서 업로드" },
  { href: "/bots/new/embedding", label: "임베딩" },
  { href: "/bots/new/repo", label: "레포 선택" },
  { href: "/bots/new/confirm", label: "PR 생성" },
];
