"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Reveal } from "./reveal";

// 섹션을 화면에 고정해 두고, 스크롤하는 만큼 가운데 카드를 하나씩 넘긴다.
// 이전 카드는 왼쪽, 다음 카드는 오른쪽으로 밀려나며 흐려진다.
// 좁은 화면이나 "동작 줄이기" 설정에서는 Figma 원래 배치(격자 + 떠오르기)로 보여준다.

/** 섹션 진행도 0~1. top: 섹션 상단의 화면 기준 위치 */
export function scrollProgress(top: number, height: number, viewport: number) {
  const distance = height - viewport;
  if (distance <= 0) return 0;
  return Math.min(1, Math.max(0, -top / distance));
}

/** 진행도 → 지금 가운데 있는 카드(소수). 처음과 끝 10%는 머문다 */
export function activeIndex(progress: number, count: number) {
  const t = Math.min(1, Math.max(0, (progress - 0.1) / 0.8));
  return t * (count - 1);
}

/** offset: 가운데 카드로부터 떨어진 칸 수 (음수는 왼쪽) */
export function cardMotion(offset: number) {
  const d = Math.abs(offset);
  return {
    x: offset * SLIDE_GAP,
    scale: Math.max(0.8, 1 - d * 0.08),
    opacity: Math.max(0, 1 - d * 0.65),
  };
}

const SLIDE_GAP = 620; // 옆 카드까지 거리(px)
const SCROLL_PER_CARD = 70; // 카드 하나 넘기는 데 드는 스크롤(vh)
const PINNED_QUERY = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

export function PinnedCards({
  heading,
  cards,
  slides = cards,
  containerClassName = "",
  staticClassName = "",
  gridClassName = "",
}: {
  heading: React.ReactNode;
  /** 기본 배치(격자)에서 보여줄 카드 */
  cards: React.ReactNode[];
  /** 고정 배치에서 하나씩 넘길 카드. 없으면 cards 사용 */
  slides?: React.ReactNode[];
  /** 좌우 여백·최대 폭 (두 배치 공통) */
  containerClassName?: string;
  /** 기본 배치의 위아래 여백 */
  staticClassName?: string;
  gridClassName?: string;
}) {
  const pinned = useMediaQuery(PINNED_QUERY);
  // 고정 배치 높이. 서버 렌더 때부터 CSS(lg + 움직임 허용)로 잡아 두어 로드 후 페이지 길이가 튀지 않게 한다
  const pinnedHeight = `${100 + (slides.length - 1) * SCROLL_PER_CARD}vh`;
  const outerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!pinned) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = outerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setActive(activeIndex(scrollProgress(rect.top, rect.height, window.innerHeight), slides.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pinned, slides.length]);

  if (!pinned) {
    return (
      <div
        style={{ "--pinned-h": pinnedHeight } as React.CSSProperties}
        className="lg:motion-safe:h-(--pinned-h)"
      >
        <div className={`${containerClassName} ${staticClassName}`}>
          <Reveal>{heading}</Reveal>
          <div className={gridClassName}>
            {cards.map((card, i) => (
              <Reveal key={i} delay={i * 100}>
                {card}
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={outerRef}
      style={{ height: pinnedHeight }}
    >
      <div className="sticky top-0 flex h-screen flex-col justify-center gap-14 overflow-hidden">
        <div className={containerClassName}>
          <Reveal>{heading}</Reveal>
        </div>
        <div className="grid justify-items-center">
          {slides.map((slide, i) => {
            const offset = i - active;
            const { x, scale, opacity } = cardMotion(offset);
            const current = Math.round(active) === i;
            return (
              <div
                key={i}
                className="[grid-area:1/1] will-change-transform"
                style={{
                  transform: `translateX(${x}px) scale(${scale})`,
                  opacity,
                  zIndex: current ? 1 : 0,
                }}
              >
                {slide}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// 서버 렌더와 첫 화면은 기본 배치(false)로 그리고, 브라우저에서 조건이 맞으면 고정 배치로 바꾼다
function useMediaQuery(query: string) {
  // subscribe가 렌더마다 새로 만들어지면 스크롤할 때마다 리스너를 뗐다 붙인다
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => typeof window.matchMedia === "function" && window.matchMedia(query).matches,
    () => false,
  );
}
