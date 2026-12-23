// OBot 도우미가 고르는 준비된 답. 내용은 Obot-Server 의 README · docs/spec.md 와 실제 제한값 기준이다
// 기능이 바뀌면 여기 문구도 같이 고친다

import { MAX_DATA_FILE_MB } from "./data-file";

export const GUIDE_EXAMPLES = ["OBot이 뭐예요?", "어떻게 써요?", "무료로 쓸 수 있어요?"];

export const GUIDE_UNKNOWN =
  "그 질문은 제가 아직 답할 수 없어요. 사용 방법, 파일 형식, 요금, API 키, 레포 연결 같은 OBot 기능을 물어봐 주세요.";

// keywords 는 띄어쓰기 없는 소문자. 맞은 낱말의 글자 수 합이 가장 큰 답을 고르고, 같으면 위에 있는 답을 쓴다
const TOPICS: { keywords: string[]; answer: string }[] = [
  {
    keywords: ["api키", "키를", "키가", "키는", "llm키", "비밀키", "토큰", ".env", "맡겨", "맡기"],
    answer:
      "Claude · GPT API 키는 내 서비스의 .env에만 넣고, OBot 서버로 전송되지 않아요. PR 코드에도 키 값은 들어가지 않아요.",
  },
  {
    keywords: ["레포", "저장소", "repo", "코드", "권한", "안전", "접근"],
    answer:
      "OBot은 직접 연결한 레포에만 접근해요. 기존 브랜치를 바로 바꾸지 않고 새 브랜치에서 PR을 보내니, 내용을 확인하고 머지하면 돼요.",
  },
  {
    keywords: ["개인정보", "데이터는", "어디로", "어디에저장", "유출", "보안", "학습", "전송"],
    answer:
      "올린 문서는 OBot 서버에 저장돼요. 챗봇 설정을 만들 때 문서 내용 일부(최대 20건)를 Claude에 보내니, 민감한 개인정보는 빼고 올려 주세요.",
  },
  {
    keywords: ["fastapi", "django", "장고", "flask", "spring", "스프링", "node", "express", "프레임워크", "파이썬", "python", "언어"],
    answer: "지금은 FastAPI 프로젝트를 지원해요. 다른 프레임워크는 아직 지원하지 않아요.",
  },
  {
    keywords: ["바뀌면", "바꾸", "수정", "교체", "업데이트", "문서추가", "문서삭제", "변경"],
    answer:
      "내 데이터에서 문서를 추가하거나 교체, 삭제한 뒤 PR을 보내면 돼요. 그 PR을 머지하면 챗봇에 반영돼요.",
  },
  {
    keywords: ["머지", "merge", "배포", "그다음", "pr받", "적용", "엔드포인트"],
    answer:
      "PR을 머지하고 .env에 필요한 키를 넣은 다음 서비스를 배포하면 돼요. 그러면 내 서비스에 챗봇 API가 생겨요. 채팅 화면은 이 API를 불러서 직접 만들면 돼요.",
  },
  {
    keywords: ["봇몇", "봇은몇", "봇을몇", "봇최대", "봇은최대", "봇을최대", "봇제한", "봇개수", "봇여러", "봇을여러", "봇3개", "봇을더"],
    answer:
      "봇은 한 계정에 최대 3개까지 만들 수 있어요. 이미 3개라면 쓰지 않는 봇을 내 봇에서 삭제한 뒤 새로 만들어 주세요.",
  },
  {
    keywords: ["파일", "형식", "확장자", "csv", "json", "엑셀", "excel", "xlsx", "pdf", "워드", "용량", "크기", "업로드", "mb"],
    answer:
      `JSON, JSONL, CSV 파일을 올릴 수 있어요. 파일 하나에 ${MAX_DATA_FILE_MB}MB, 계정 전체로는 100MB까지예요. 엑셀 파일은 CSV로 저장해서 올려 주세요.`,
  },
  {
    keywords: ["무료", "유료", "요금", "가격", "비용", "얼마", "결제", "공짜"],
    answer:
      "OBot 임베딩과 OBot LLM은 무료예요. Claude나 GPT로 답하게 하면 내 API 키로 쓴 만큼 해당 회사에 비용을 내요.",
  },
  {
    keywords: ["claude", "클로드", "gpt", "openai", "llm", "모델", "어떤ai"],
    answer: "답변 AI는 Claude, GPT, OBot LLM 중에서 고를 수 있어요. API 키가 없으면 무료인 OBot LLM을 쓰면 돼요.",
  },
  {
    keywords: ["임베딩", "embedding", "voyage"],
    answer:
      "임베딩은 문서를 뜻으로 검색할 수 있게 바꾸는 과정이에요. 무료인 OBot 임베딩을 쓰거나, OpenAI 호환 임베딩을 직접 연결할 수 있어요.",
  },
  {
    keywords: ["rag", "래그", "몰라도", "어려워", "초보"],
    answer:
      "RAG는 AI가 내 문서에서 근거를 찾아 답하는 방식이에요. 몰라도 괜찮아요. 파일을 올리고 옵션을 고르면 OBot이 설정을 만들어요.",
  },
  {
    keywords: ["로그인", "가입", "계정", "깃허브", "github", "datagsm"],
    answer: "GitHub 계정으로 로그인해요. PR을 받으려면 GitHub 레포도 연결해야 해요.",
  },
  {
    keywords: ["어떻게", "사용법", "사용방법", "쓰는법", "시작", "만들", "순서", "방법"],
    answer:
      "로그인한 뒤 ‘새 봇 만들기’를 누르세요. 봇의 역할을 적고 프롬프트를 다듬은 다음 임베딩, 문서, 레포를 차례로 고르면 OBot이 PR을 보내요.",
  },
  {
    keywords: ["obot이", "obot은", "obot뭐", "오봇", "뭐예요", "뭐야", "뭔가요", "무엇", "소개", "기능", "서비스"],
    answer:
      "OBot은 데이터 파일로 챗봇을 만들어 주는 서비스예요. 파일을 올리면 챗봇 코드를 만들어 내 GitHub 레포에 Pull Request로 보내요.",
  },
  {
    keywords: ["안녕", "하이", "hello"],
    answer: "안녕하세요! OBot에 대해 궁금한 걸 물어봐 주세요.",
  },
];

export function findGuideAnswer(question: string): string {
  const text = question.toLowerCase().replace(/\s/g, "");
  let best = { score: 0, answer: GUIDE_UNKNOWN };
  for (const { keywords, answer } of TOPICS) {
    const score = keywords.reduce((sum, k) => (text.includes(k) ? sum + k.length : sum), 0);
    if (score > best.score) best = { score, answer };
  }
  return best.answer;
}
