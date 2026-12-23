// 백엔드 세션 쿠키 이름 (Obot-Server app/config.py 의 session_cookie 와 같다)
export const SESSION_COOKIE = "obot_session";

/** 정지된 계정에 이유를 보여 주는 곳 */
export const SUSPENDED_URL = "/suspended";
export const SUSPENDED_CODE = "ACCOUNT_SUSPENDED";

/** 로그인이 만료됐을 때 보내는 곳. proxy 는 expired 가 있으면 쿠키가 남아 있어도 로그인 화면을 연다 */
export const EXPIRED_LOGIN_URL = "/login?expired=1";
