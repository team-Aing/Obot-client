"use client";

import { useEffect, useRef, useState } from "react";

// 스크롤해서 화면에 들어오면 아래에서 위로 떠오르며 나타난다 (한 번만).
// 서버 렌더와 JS 실행 전에는 보이는 상태로 그리고, 브라우저에서 화면 밖에 있는 것만 숨겼다가 띄운다.
// 그래서 JS가 늦거나 실패해도 내용이 사라지지 않는다.
// 움직임 줄이기 설정을 켠 사용자에게는 바로 보여준다.
export function Reveal({
  children,
  delay = 0,
  as: Tag = "div",
  className = "",
}: {
  children: React.ReactNode;
  /** 나타나기 전 대기 시간(ms). 같은 줄 항목을 순서대로 띄울 때 쓴다 */
  delay?: number;
  as?: "div" | "li";
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    // 지원하지 않는 환경에서는 그냥 보이는 상태로 둔다
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            setHidden(true);
            continue;
          }
          setHidden(false);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-state={hidden ? "hidden" : "visible"}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-[opacity,translate] duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${hidden ? "translate-y-6 opacity-0" : "translate-y-0 opacity-100"} ${className}`}
    >
      {children}
    </Tag>
  );
}
