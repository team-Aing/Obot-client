import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Activity, useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Wizard, useWizardDraft } from "./wizard";

let pathname = "/bots/new/input";
const push = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push, replace: vi.fn() }),
}));

const STEPS = [
  { href: "/bots/new/input", label: "입력" },
  { href: "/bots/new/confirm", label: "다듬기" },
];

function renderBotWizard() {
  return render(
    <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={{}} autoNext={false} variant="bot">
      <p>단계 내용</p>
    </Wizard>,
  );
}

describe("Wizard", () => {
  // 만들기 화면은 단계에만 집중하도록 왼쪽 위에 로고·화면 이름을 두지 않는다
  it("봇 만들기 첫 단계 왼쪽 위에 로고와 화면 이름이 없다", () => {
    pathname = "/bots/new/input";
    const { container } = renderBotWizard();
    expect(container.querySelector('img[src*="/brand/mark"]')).toBeNull();
    expect(screen.queryByText("봇 만들기")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "취소" })).toBeInTheDocument();
  });

  it("다음 단계부터는 왼쪽 위에 이전 단계로 돌아가는 링크가 있다", () => {
    pathname = "/bots/new/confirm";
    renderBotWizard();
    expect(screen.getByRole("link", { name: "입력" })).toHaveAttribute("href", "/bots/new/input");
  });

  // 봇 만들기는 입력부터 PR까지 한 흐름: 6단계 모두 같은 배경 · 같은 뒤로/취소 색 (보라색 아님)
  it("봇 만들기는 어느 단계든 같은 배경과 같은 뒤로 · 취소 색을 쓴다", () => {
    const steps = [
      { href: "/bots/new/input", label: "입력" },
      { href: "/bots/new/prompt", label: "다듬기" },
      { href: "/bots/new/docs", label: "문서 업로드" },
    ];
    const look = (path: string, backLabel: string) => {
      pathname = path;
      const { container, unmount } = render(
        <Wizard title="봇 만들기" steps={steps} cancelHref="/bots" initialDraft={{}} autoNext={false} variant="bot">
          <p>단계 내용</p>
        </Wizard>,
      );
      const back = screen.getByRole("link", { name: backLabel });
      const result = {
        bg: (container.firstElementChild as HTMLElement).className.match(/bg-[\w-]+/)?.[0],
        back: back.className.match(/text-app-[\w-]+/)?.[0],
        cancel: screen.getByRole("button", { name: "취소" }).className.match(/text-app-[\w-]+/)?.[0],
        icon: back.querySelector("img")?.getAttribute("src"),
      };
      unmount();
      return result;
    };

    const prompt = look("/bots/new/prompt", "입력");
    const docs = look("/bots/new/docs", "다듬기");
    expect(prompt).toEqual(docs);
    expect(prompt.bg).toBe("bg-canvas"); // 헤더 있는 화면과 같은 배경
    expect(prompt.back).toBe("text-app-title");
    expect(prompt.cancel).toBe("text-app-title");
    expect(prompt.icon).not.toContain("purple");
  });
});

// Next 16 은 나간 화면을 숨겨 두고(Activity) 다시 보여 준다: 그만두기를 누르면 창과 입력값을 정리하고 나가야
// 다시 봇 만들기에 들어왔을 때 "그만둘까요?" 창이 떠 있지 않고 처음부터 시작한다
describe("Wizard 그만두기", () => {
  function NameField() {
    const { draft, setDraft } = useWizardDraft<{ name: string }>();
    return <input aria-label="이름" value={draft.name} onChange={(e) => setDraft({ name: e.target.value })} />;
  }

  // 보이는 동안 입력값을 비우면 그 단계 화면이 빈 값으로 다시 일을 시작한다(다듬기 단계가 빈 프롬프트를 만듦).
  // 그래서 나가기만 하고, 화면이 숨겨질 때 비운다
  it("그만두기를 누르면 확인 창을 닫고 나가고, 다시 들어오면 입력값이 비어 있다", () => {
    pathname = "/bots/new/input";
    const ui = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={{ name: "" }} autoNext={false} variant="bot">
          <NameField />
        </Wizard>
      </Activity>
    );
    const { rerender } = render(ui("visible"));
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "쇼핑 도우미" } });
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "그만두기" }));

    expect(push).toHaveBeenCalledWith("/bots");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("이름")).toHaveValue("쇼핑 도우미"); // 떠나는 동안엔 그대로

    rerender(ui("hidden"));
    rerender(ui("visible"));
    expect(screen.getByLabelText("이름")).toHaveValue("");
  });

  // 봇 만들기는 문서 단계부터 서버에 RAG 를 만들어 둔다: 그만두면 그것도 지우게 알린다
  it("그만두기를 누르면 onQuit 에 그때 입력값을 넘긴다", () => {
    pathname = "/bots/new/input";
    const onQuit = vi.fn();
    render(
      <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={{ name: "" }} autoNext={false} onQuit={onQuit}>
        <NameField />
      </Wizard>,
    );
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "쇼핑 도우미" } });
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(onQuit).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "그만두기" }));
    expect(onQuit).toHaveBeenCalledWith({ name: "쇼핑 도우미" });
  });
});

// 봇 만들기 중 새로고침하거나 탭을 다시 열어도(같은 탭) 입력한 내용이 남아 있어야 한다
describe("Wizard 입력값 저장", () => {
  const KEY = "test:draft";
  afterEach(() => window.sessionStorage.clear());

  type Draft = { name: string; status: string };
  const INITIAL: Draft = { name: "", status: "ready" };

  function Fields() {
    const { draft, setDraft, finishDraft } = useWizardDraft<Draft>();
    return (
      <>
        <input aria-label="이름" value={draft.name} onChange={(e) => setDraft({ name: e.target.value })} />
        <p>상태: {draft.status}</p>
        <button type="button" onClick={finishDraft}>
          다 만들었어요
        </button>
      </>
    );
  }

  function renderSaved(restoreDraft?: (saved: Draft) => Draft) {
    return render(
      <Wizard
        title="봇 만들기"
        steps={STEPS}
        cancelHref="/bots"
        initialDraft={INITIAL}
        autoNext={false}
        storageKey={KEY}
        restoreDraft={restoreDraft}
      >
        <Fields />
      </Wizard>,
    );
  }

  it("입력한 내용은 새로 그려도(새로고침) 그대로 돌아온다", () => {
    pathname = "/bots/new/input";
    const first = renderSaved();
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "쇼핑 도우미" } });
    first.unmount();

    renderSaved();
    expect(screen.getByLabelText("이름")).toHaveValue("쇼핑 도우미");
  });

  it("되살릴 때 restoreDraft 로 멈춘 상태를 고칠 수 있다", () => {
    window.sessionStorage.setItem(KEY, JSON.stringify({ name: "a", status: "reading" }));
    renderSaved((saved) => ({ ...saved, status: saved.status === "reading" ? "error" : saved.status }));
    expect(screen.getByText("상태: error")).toBeInTheDocument();
  });

  it("저장된 값이 깨져 있으면 처음 값으로 시작한다", () => {
    window.sessionStorage.setItem(KEY, "{깨짐");
    renderSaved();
    expect(screen.getByLabelText("이름")).toHaveValue("");
  });

  it("그만두기를 누르면 저장한 내용도 지운다", () => {
    pathname = "/bots/new/input";
    renderSaved();
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "쇼핑 도우미" } });
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "그만두기" }));
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it("다 만들고 나면 저장본을 지우고, 그 뒤 바뀐 값은 저장하지 않는다", () => {
    renderSaved();
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "쇼핑 도우미" } });
    fireEvent.click(screen.getByRole("button", { name: "다 만들었어요" }));
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
    // 완료 화면은 지금 입력값을 그대로 보여 준다
    expect(screen.getByLabelText("이름")).toHaveValue("쇼핑 도우미");
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "다른 봇" } });
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it("새로고침 직후(서버 화면 → 하이드레이션)에도 단계 화면은 되살린 값으로 처음 그려진다", async () => {
    window.sessionStorage.setItem(KEY, JSON.stringify({ name: "저장된 봇", status: "ready" }));
    const seen: string[] = [];
    function Probe() {
      const { draft } = useWizardDraft<Draft>();
      // 다듬기 단계처럼 처음 그려질 때 값을 보고 일을 시작하는 화면
      useEffect(() => {
        seen.push(draft.name);
      }, []); // eslint-disable-line react-hooks/exhaustive-deps
      return <p>이름: {draft.name}</p>;
    }
    const ui = (
      <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={INITIAL} autoNext={false} storageKey={KEY}>
        <Probe />
      </Wizard>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(ui);
    document.body.appendChild(container);
    const root = await act(async () => hydrateRoot(container, ui));
    expect(seen).toEqual(["저장된 봇"]);
    expect(container.textContent).toContain("이름: 저장된 봇");
    act(() => root.unmount());
    container.remove();
  });

  it("다 만든 뒤 봇 만들기를 떠나면(숨겨지면) 다음엔 처음부터 시작한다", () => {
    const ui = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={INITIAL} autoNext={false} storageKey={KEY}>
          <Fields />
        </Wizard>
      </Activity>
    );
    const { rerender } = render(ui("visible"));
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "쇼핑 도우미" } });
    fireEvent.click(screen.getByRole("button", { name: "다 만들었어요" }));
    rerender(ui("hidden"));
    rerender(ui("visible"));
    expect(screen.getByLabelText("이름")).toHaveValue("");
    // 다시 적으면 다시 저장된다
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "새 봇" } });
    expect(window.sessionStorage.getItem(KEY)).toContain("새 봇");
  });

  it("다 만든 뒤 떠나면 단계 화면이 들고 있던 상태(PR 완료 화면 등)도 새로 시작한다", () => {
    function Step() {
      const { finishDraft } = useWizardDraft<Draft>();
      const [done, setDone] = useState(false);
      return done ? <p>PR 완료</p> : <button onClick={() => { finishDraft(); setDone(true); }}>PR 생성</button>;
    }
    const ui = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={INITIAL} autoNext={false} storageKey={KEY}>
          <Step />
        </Wizard>
      </Activity>
    );
    const { rerender } = render(ui("visible"));
    fireEvent.click(screen.getByRole("button", { name: "PR 생성" }));
    expect(screen.getByText("PR 완료")).toBeInTheDocument();
    rerender(ui("hidden"));
    rerender(ui("visible"));
    expect(screen.getByRole("button", { name: "PR 생성" })).toBeInTheDocument();
    expect(screen.queryByText("PR 완료")).not.toBeInTheDocument();
  });

  // PR 완료 화면에서 넣은 문서를 보고 돌아오면 완료 화면이 그대로 있어야 한다
  describe("돌아올 수 있게 두고 떠나면", () => {
    function Step() {
      const { finishDraft, keepOnLeave } = useWizardDraft<Draft>();
      const [done, setDone] = useState(false);
      return done ? <button onClick={keepOnLeave}>문서 보기</button> : <button onClick={() => { finishDraft(); setDone(true); }}>PR 생성</button>;
    }
    const ui = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Wizard title="봇 만들기" steps={STEPS} cancelHref="/bots" initialDraft={INITIAL} autoNext={false} storageKey={KEY}>
          <Step />
        </Wizard>
      </Activity>
    );
    const leave = () => {
      pathname = "/bots/new/confirm";
      const { rerender } = render(ui("visible"));
      fireEvent.click(screen.getByRole("button", { name: "PR 생성" }));
      fireEvent.click(screen.getByRole("button", { name: "문서 보기" }));
      rerender(ui("hidden"));
      return rerender;
    };

    it("같은 화면으로 돌아오면 완료 화면이 남아 있고, 그 뒤 그냥 떠나면 비운다", () => {
      const rerender = leave();
      rerender(ui("visible"));
      expect(screen.getByRole("button", { name: "문서 보기" })).toBeInTheDocument();
      rerender(ui("hidden"));
      rerender(ui("visible"));
      expect(screen.getByRole("button", { name: "PR 생성" })).toBeInTheDocument();
    });

    it("돌아오지 않고 새 봇을 만들면 처음부터 시작한다", () => {
      const rerender = leave();
      pathname = "/bots/new/input";
      rerender(ui("visible"));
      expect(screen.getByRole("button", { name: "PR 생성" })).toBeInTheDocument();
    });
  });
});
