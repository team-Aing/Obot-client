import { Wizard } from "@/components/wizard";
import type { BotDraft } from "./draft";

const STEPS = [
  { href: "/bots/new/input", label: "입력" },
  { href: "/bots/new/confirm", label: "확인" },
];

const INITIAL: BotDraft = { name: "", ragId: "", tone: "formal" };

export default function NewBotLayout({ children }: { children: React.ReactNode }) {
  return (
    <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={INITIAL}>
      {children}
    </Wizard>
  );
}
