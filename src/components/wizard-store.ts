// 위저드 입력값 보관소: 메모리에 들고 있으면서 key 가 있으면 sessionStorage 에도 적어 둔다.
// sessionStorage 는 탭 하나에만 남는다: 새로고침 · 실수로 다른 화면에 갔다 와도 이어서 하고, 탭을 닫으면 사라진다.
// useSyncExternalStore 로 읽어서, 서버 · 하이드레이션 때는 처음 값을 쓰고 그 뒤에 저장본으로 바꾼다.

export interface DraftStore<T> {
  subscribe: (listener: () => void) => () => void;
  get: () => T;
  getInitial: () => T;
  set: (next: T) => void;
  /** 다 만들었다: 저장본을 지우고 더는 저장하지 않는다. 메모리 값은 완료 화면에서 쓰도록 남긴다 */
  finish: () => void;
  finished: () => boolean;
  /** 처음 값으로 되돌리고 저장본도 지운다 */
  reset: () => void;
}

export function createDraftStore<T extends object>(
  initial: T,
  key?: string,
  restore?: (saved: T) => T,
): DraftStore<T> {
  let value: T | undefined;
  let saving = true;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  function load(): T {
    if (!key || typeof window === "undefined") return initial;
    try {
      const raw = window.sessionStorage.getItem(key);
      if (!raw) return initial;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return initial;
      const saved = { ...initial, ...parsed } as T;
      return restore ? restore(saved) : saved;
    } catch {
      return initial; // 깨진 값 · 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)
    }
  }

  function save() {
    if (!key || typeof window === "undefined") return;
    try {
      // 처음 값 그대로면 남길 것이 없다
      if (saving && value !== undefined && value !== initial) window.sessionStorage.setItem(key, JSON.stringify(value));
      else window.sessionStorage.removeItem(key);
    } catch {
      // 용량 초과 등: 저장은 못 해도 메모리 값으로 계속 진행한다
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get() {
      if (value === undefined) value = load();
      return value;
    },
    getInitial: () => initial,
    set(next) {
      value = next;
      save();
      emit();
    },
    finish() {
      saving = false;
      save();
    },
    finished: () => !saving,
    reset() {
      saving = true;
      value = initial;
      save();
      emit();
    },
  };
}
