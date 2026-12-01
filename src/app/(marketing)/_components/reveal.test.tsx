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
  it("화면에 들어오기 전에는 숨겨 두고, 들어오면 보여준다", () => {
    render(<Reveal>안녕</Reveal>);
    const el = screen.getByText("안녕");

    expect(el).toHaveAttribute("data-revealed", "false");

    act(() => trigger([{ isIntersecting: true, target: el }]));

    expect(el).toHaveAttribute("data-revealed", "true");
    expect(unobserve).toHaveBeenCalledWith(el);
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
