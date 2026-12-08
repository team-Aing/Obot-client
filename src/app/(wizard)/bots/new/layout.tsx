import { Wizard } from "@/components/wizard";
import type { BotDraft } from "./draft";

const STEPS = [
  { href: "/bots/new/input", label: "입력" },
  { href: "/bots/new/confirm", label: "다듬기" },
];

const INITIAL: BotDraft = {
  name: "",
  ragId: "",
  documentIds: [],
  role: "",
  tone: "friendly",
  language: "한국어",
  prompt: "",
};

// Figma "봇 만들기" → "봇 만들기 2"
export default function NewBotLayout({ children }: { children: React.ReactNode }) {
  return (
    <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={INITIAL} autoNext={false} variant="bot">
      {children}
    </Wizard>
  );
}
