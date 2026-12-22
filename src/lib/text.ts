// 화면 문구용 작은 도우미

const INITIAL = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const MEDIAL = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const FINAL = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];

/** 한글을 로마자로 (받침·첫소리 단순 표기, 브랜치 이름용) */
export function romanize(text: string) {
  return Array.from(text, (ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return ch;
    return INITIAL[Math.floor(code / 588)] + MEDIAL[Math.floor((code % 588) / 28)] + FINAL[code % 28];
  }).join("");
}

const SLUG_MAX = 100; // 서버의 봇 주소 길이 제한 (Obot-Server app/slugs.py)

/** 길면 되도록 낱말 사이(-)에서 자른다 */
function cutSlug(slug: string) {
  if (slug.length <= SLUG_MAX) return slug;
  const cut = slug.slice(0, SLUG_MAX);
  const lastWord = slug[SLUG_MAX] === "-" ? -1 : cut.lastIndexOf("-");
  return (lastWord > 0 ? cut.slice(0, lastWord) : cut).replace(/-$/, "");
}

/** RAG 이름 → OBot 이 만들 브랜치 이름 (상품 안내 → obot/sangpum-annae). obot/ 뒤는 봇 주소로도 쓴다 */
export function branchNameFor(name: string) {
  const slug = romanize(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `obot/${cutSlug(slug) || "new-rag"}`;
}

/** 받침이 있으면 a, 없으면 b (이/가 · 을/를 · 으로/로) */
export function josa(word: string, a: string, b: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return b;
  return code % 28 === 0 ? b : a;
}

export function timeAgo(date: string, now = new Date()) {
  const minutes = Math.floor((now.getTime() - new Date(date).getTime()) / 60000);
  if (minutes < 5) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return `${Math.floor(days / 7)}주 전`;
}
