// OBot 도우미 (화면 오른쪽 아래 채팅)
import { findGuideAnswer } from "../guide";

/** 서버에 채팅 API 가 아직 없어서 실제 API 모드에서도 준비된 답을 고른다. API 가 나오면 이 함수 안쪽만 바꾼다 */
export async function askGuide(question: string): Promise<string> {
  return findGuideAnswer(question);
}
