// 백엔드 세션 쿠키 이름 (Obot-Server app/config.py 의 session_cookie 와 같다)
export const SESSION_COOKIE = "obot_session";

/** 정지된 계정에 이유를 보여 주는 곳 */
export const SUSPENDED_URL = "/suspended";
export const SUSPENDED_CODE = "ACCOUNT_SUSPENDED";
/** 정지 안내에서 로그아웃하는 주소. 정지된 계정은 CSRF 토큰을 못 받아 API 로그아웃을 쓸 수 없다 */
export const SUSPENDED_LOGOUT_URL = `${SUSPENDED_URL}/logout`;

/** 서버 렌더링 중 정지 안내로 보내는 redirect 인지 (Next 가 던지는 에러의 digest 에 주소가 들어 있다) */
export const isSuspendedRedirect = (e: unknown) =>
  String((e as { digest?: unknown } | null)?.digest).startsWith("NEXT_REDIRECT") &&
  String((e as { digest?: unknown }).digest).includes(`;${SUSPENDED_URL};`);

/** 로그인이 만료됐을 때 보내는 곳. proxy 는 expired 가 있으면 쿠키가 남아 있어도 로그인 화면을 연다 */
export const EXPIRED_LOGIN_URL = "/login?expired=1";
