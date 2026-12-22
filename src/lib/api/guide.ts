// OBot 도우미 (화면 오른쪽 아래 채팅). 명세서 F-19: POST /guide/chat
import { findGuideAnswer, GUIDE_UNKNOWN } from "../guide";
import { apiFetch, USE_MOCK } from "./client";

export interface GuideTurn {
  role: "user" | "assistant";
  content: string;
}

// 서버 제한: 앞 대화 6개, 하나에 1000자
const MAX_TURNS = 6;
const MAX_CHARS = 1000;

// 글자 단위로 자른다: slice 는 이모지를 반으로 잘라 서버가 거절한다
const cut = (text: string) => Array.from(text).slice(0, MAX_CHARS).join("");

/** 서버의 도우미에게 묻는다. 서버가 답하지 못하면 준비된 답을 쓰고, 그것도 없으면 에러를 던진다 */
export async function askGuide(question: string, history: GuideTurn[] = []): Promise<string> {
  const ready = findGuideAnswer(question);
  if (USE_MOCK) return ready;
  try {
    const { answer } = await apiFetch<{ answer: string }>("/guide/chat", {
      method: "POST",
      public: true,
      json: {
        message: question,
        history: history.slice(-MAX_TURNS).map(({ role, content }) => ({ role, content: cut(content) })),
      },
    });
    return answer;
  } catch (e) {
    if (ready === GUIDE_UNKNOWN) throw e;
    return ready;
  }
}
