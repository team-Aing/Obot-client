"use client";

import { ArrowUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { BrandMark } from "@/components/logo";
import { apiErrorMessage } from "@/lib/api/client";
import { askGuide, type GuideTurn } from "@/lib/api/guide";
import { GUIDE_EXAMPLES } from "@/lib/guide";

interface Message {
  from: "user" | "guide";
  text: string;
  failed?: boolean; // 답 대신 보여 준 안내: 다음 질문에 앞 대화로 보내지 않는다
}

// 답을 받은 질문과 답만 짝지어 앞 대화로 보낸다
function answeredTurns(messages: Message[]): GuideTurn[] {
  return messages.flatMap((m, i) => {
    const answer = messages[i + 1];
    if (m.from !== "user" || !answer || answer.failed) return [];
    return [
      { role: "user" as const, content: m.text },
      { role: "assistant" as const, content: answer.text },
    ];
  });
}

const FOCUS_RING = "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

// OBot 기능을 물어보는 채팅 (피그마에 없어 직접 디자인). 확인 창(z-50) · PR 생성 화면(z-40)보다 아래에 둔다
export function GuideChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // 열면 입력칸, 닫으면 다시 버튼으로 초점을 옮긴다 (처음 그릴 때는 그대로)
  useEffect(() => {
    if (open) input.current?.focus();
    else if (wasOpen.current) launcher.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, messages, waiting]);

  async function ask(value: string) {
    const question = value.trim();
    if (!question || waiting) return;
    setText("");
    setWaiting(true);
    setMessages((prev) => [...prev, { from: "user", text: question }]);
    input.current?.focus(); // 누른 예시 버튼이 사라져도 이어서 입력할 수 있게
    const reply: Message = await askGuide(question, answeredTurns(messages)).then(
      (answer) => ({ from: "guide", text: answer }),
      (e) => ({ from: "guide", text: apiErrorMessage(e, "답을 가져오지 못했어요. 잠시 뒤 다시 물어봐 주세요."), failed: true }),
    );
    setMessages((prev) => [...prev, reply]);
    setWaiting(false);
  }

  if (!open) {
    return (
      <button
        ref={launcher}
        type="button"
        aria-label="OBot 도우미 열기"
        onClick={() => setOpen(true)}
        className={cn(
          "fixed right-4 bottom-4 z-30 flex size-14 items-center justify-center rounded-full border border-line bg-app-surface shadow-lg transition-colors hover:bg-tile sm:right-6 sm:bottom-6",
          FOCUS_RING,
        )}
      >
        <BrandMark width={28} height={30} />
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="OBot 도우미"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.nativeEvent.isComposing) setOpen(false);
      }}
      className="fixed right-4 bottom-4 z-30 flex h-[520px] max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] max-w-[368px] flex-col overflow-hidden rounded-[20px] border border-line bg-app-surface shadow-xl sm:right-6 sm:bottom-6"
    >
      <div className="flex items-center gap-2.5 border-b border-line py-3 pr-3 pl-5">
        <BrandMark width={22} height={24} />
        <p className="flex-1 text-base leading-[1.4] font-bold text-fg-1">OBot 도우미</p>
        <button
          type="button"
          aria-label="닫기"
          onClick={() => setOpen(false)}
          className={cn("flex size-9 items-center justify-center rounded-full text-fg-2 hover:bg-tile", FOCUS_RING)}
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <div ref={log} role="log" aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-5">
        <Bubble from="guide">안녕하세요! OBot에 대해 궁금한 걸 물어보세요.</Bubble>
        {messages.map((m, i) => (
          <Bubble key={i} from={m.from}>
            {m.text}
          </Bubble>
        ))}
        {waiting && <TypingBubble />}
        {messages.length === 0 && (
          <div className="flex flex-col items-start gap-2">
            {GUIDE_EXAMPLES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => ask(q)}
                className={cn(
                  "rounded-full border border-line px-3.5 py-2 text-sm leading-[1.4] font-medium text-fg-1 hover:bg-tile",
                  FOCUS_RING,
                )}
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
        className="flex items-center gap-2 border-t border-line p-3"
      >
        {/* 글자 크기 16px: 더 작으면 iOS 가 입력할 때 화면을 확대한다 */}
        <input
          ref={input}
          aria-label="질문"
          value={text}
          maxLength={200}
          autoComplete="off"
          placeholder="질문을 입력해 주세요"
          onChange={(e) => setText(e.target.value)}
          className={cn("h-11 min-w-0 flex-1 rounded-[10px] bg-tile px-3.5 text-base text-fg-1 placeholder:text-fg-3", FOCUS_RING)}
        />
        <button
          type="submit"
          aria-label="보내기"
          disabled={waiting || !text.trim()}
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-inverse text-on-inverse disabled:bg-app-disabled disabled:text-app-disabled-text",
            FOCUS_RING,
          )}
        >
          <ArrowUp size={18} aria-hidden />
        </button>
      </form>
    </div>
  );
}

function Bubble({ from, children }: { from: Message["from"]; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        "max-w-[85%] rounded-[14px] px-3.5 py-2.5 text-[15px] leading-[1.6] whitespace-pre-line break-keep wrap-anywhere",
        from === "user" ? "self-end bg-brand text-on-inverse" : "self-start bg-tile text-fg-1",
      )}
    >
      {children}
    </p>
  );
}

// 멈춘 게 아니라 답을 준비하는 중임을 보여 준다: 점 세 개가 차례로 튄다
function TypingBubble() {
  return (
    <Bubble from="guide">
      <span className="sr-only">답변 준비 중</span>
      <span aria-hidden className="flex h-6 items-center gap-1">
        {[0, 160, 320].map((delay) => (
          <span key={delay} className="size-1.5 animate-typing-dot rounded-full bg-fg-2" style={{ animationDelay: `${delay}ms` }} />
        ))}
      </span>
    </Bubble>
  );
}
