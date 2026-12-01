import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Reveal } from "./reveal";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

let trigger: Callback;
const unobserve = vi.fn();

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: Callback) {
        trigger = cb;
      }
      observe() {}
      unobserve = unobserve;
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  unobserve.mockClear();
});

describe("Reveal", () => {
  it("처음(JS 실행 전)에는 보이는 상태로 그린다", () => {
    render(<Reveal>안녕</Reveal>);

    expect(screen.getByText("안녕")).toHaveAttribute("data-state", "visible");
  });

  it("화면 밖에 있으면 숨겨 두고, 들어오면 보여준다", () => {
    render(<Reveal>안녕</Reveal>);
    const el = screen.getByText("안녕");

    act(() => trigger([{ isIntersecting: false, target: el }]));
    expect(el).toHaveAttribute("data-state", "hidden");

    act(() => trigger([{ isIntersecting: true, target: el }]));
    expect(el).toHaveAttribute("data-state", "visible");
    expect(unobserve).toHaveBeenCalledWith(el);
  });

  it("처음부터 화면 안에 있으면 숨기지 않는다", () => {
    render(<Reveal>안녕</Reveal>);
    const el = screen.getByText("안녕");

    act(() => trigger([{ isIntersecting: true, target: el }]));

    expect(el).toHaveAttribute("data-state", "visible");
  });

  it("delay 만큼 늦게 나타난다", () => {
    render(<Reveal delay={200}>안녕</Reveal>);

    expect(screen.getByText("안녕").style.transitionDelay).toBe("200ms");
  });

  it("as 로 태그를 바꿀 수 있다", () => {
    render(
      <ul>
        <Reveal as="li">항목</Reveal>
      </ul>,
    );

    expect(screen.getByRole("listitem")).toHaveTextContent("항목");
  });
});
