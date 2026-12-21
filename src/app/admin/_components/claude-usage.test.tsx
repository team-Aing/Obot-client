import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockClaudeUsage } from "@/lib/mocks";
import { ClaudeUsageSection, budgetLevel, dayLabelEvery, fillDays, niceTicks, purposeLabel } from "./claude-usage";

describe("fillDays", () => {
  it("7d는 오늘(UTC)까지 7일을 채우고 빈 날은 0", () => {
    const days = fillDays(mockClaudeUsage.daily, "7d", "2026-12-21");
    expect(days.map((d) => d.day)).toEqual([
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
      "2026-12-21",
    ]);
    expect(days[5].estimatedCostUsd).toBe(0.14);
    expect(days[6].estimatedCostUsd).toBe(0);
  });

  it("30d는 30칸", () => {
    expect(fillDays([], "30d", "2026-12-21")).toHaveLength(30);
  });

  it("all은 첫 기록부터 오늘까지, 기록이 없으면 빈 배열", () => {
    expect(fillDays(mockClaudeUsage.daily, "all", "2026-12-21").map((d) => d.day)).toEqual(["2026-12-20", "2026-12-21"]);
    expect(fillDays([], "all", "2026-12-21")).toEqual([]);
  });

  it("오늘(UTC)보다 늦은 기록이 오면 그 날까지 늘린다 (페이지를 연 채 UTC 자정이 지난 경우)", () => {
    const daily = [{ ...mockClaudeUsage.daily[0], day: "2026-12-22" }];
    const days = fillDays(daily, "7d", "2026-12-21");
    expect(days.at(-1)).toEqual({ day: "2026-12-22", estimatedCostUsd: 0.14 });
    expect(days).toHaveLength(7);
  });

  it("월이 바뀌는 구간도 이어진다", () => {
    expect(fillDays([], "7d", "2027-01-02")[0].day).toBe("2026-12-27");
  });
});

describe("budgetLevel", () => {
  it("예산이 없거나 0이면 null", () => {
    expect(budgetLevel(0.92, null)).toBeNull();
    expect(budgetLevel(0.92, 0)).toBeNull();
  });

  it("80% 초과 warn, 100% 초과 danger", () => {
    expect(budgetLevel(16, 20)?.level).toBe("ok");
    expect(budgetLevel(16.01, 20)?.level).toBe("warn");
    expect(budgetLevel(20.01, 20)?.level).toBe("danger");
  });
});

describe("niceTicks", () => {
  it("최대값을 덮는 깔끔한 눈금 3~4칸", () => {
    expect(niceTicks(0.14)).toEqual([0, 0.05, 0.1, 0.15]);
    expect(niceTicks(1.08)).toEqual([0, 0.5, 1, 1.5]);
    expect(niceTicks(12)).toEqual([0, 5, 10, 15]);
  });
  it("모두 0이면 $0.01 한 칸", () => {
    expect(niceTicks(0)).toEqual([0, 0.01]);
  });
});

describe("dayLabelEvery", () => {
  it("7일 이하는 매일, 31일 이하는 7일마다, 그보다 길면 6개쯤", () => {
    expect(dayLabelEvery(7)).toBe(1);
    expect(dayLabelEvery(30)).toBe(7);
    expect(dayLabelEvery(120)).toBe(20);
  });
});

it("purposeLabel은 아는 용도만 한국어로 바꾼다", () => {
  expect(purposeLabel("fill")).toBe("PR 생성(설정 채우기)");
  expect(purposeLabel("prompt_draft")).toBe("봇 프롬프트 초안");
  expect(purposeLabel("new_thing")).toBe("new_thing");
});

describe("ClaudeUsageSection", () => {
  it("카드 · 예산 바 · 용도 표 · 안내 문구를 보여 준다", () => {
    render(<ClaudeUsageSection usage={mockClaudeUsage} today="2026-12-21" />);
    expect(screen.getByText("$1.14")).toBeInTheDocument();
    expect(screen.getByText("42회")).toBeInTheDocument();
    expect(screen.getByText("입력 31만 / 출력 5.2만")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
    expect(screen.getByText("PR 생성(설정 채우기)")).toBeInTheDocument();
    expect(screen.getByText(/Anthropic Console\(console\.anthropic\.com\)/)).toBeInTheDocument();
    expect(screen.queryByText(/단가를 모르는 모델/)).not.toBeInTheDocument();
  });

  it("예산이 없으면 바 대신 이번 달 금액만", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, month: { estimatedCostUsd: 0.92, budgetUsd: null } }} today="2026-12-21" />);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("이번 달 예상 비용 $0.92")).toBeInTheDocument();
  });

  it("단가 모르는 모델이 있으면 경고 한 줄", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, unpricedModels: ["a", "b"] }} today="2026-12-21" />);
    expect(screen.getByText("단가를 모르는 모델이 있어요: a, b")).toBeInTheDocument();
  });

  it("전체 기간에 기록이 없으면 빈 문구", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, period: "all", daily: [] }} today="2026-12-21" />);
    expect(screen.getByText("이 기간에 사용한 기록이 없어요")).toBeInTheDocument();
  });

  it("30일인데 기록이 하나도 없으면 빈 차트 대신 빈 문구", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, daily: [] }} today="2026-12-21" />);
    expect(screen.getByText("이 기간에 사용한 기록이 없어요")).toBeInTheDocument();
  });

  it("차트에 $ 눈금과 날짜별 금액(화면 낭독용)이 있다", () => {
    render(<ClaudeUsageSection usage={mockClaudeUsage} today="2026-12-21" />);
    const chart = screen.getByRole("figure", { name: "일별 예상 비용" });
    for (const tick of ["$0.00", "$0.05", "$0.10", "$0.15"]) expect(within(chart).getByText(tick)).toBeInTheDocument();
    expect(within(chart).getByRole("listitem", { name: "2026-12-20 $0.14" })).toBeInTheDocument();
  });

  it("7일 차트는 날짜 라벨을 매일 단다", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, period: "7d" }} today="2026-12-21" />);
    const chart = screen.getByRole("figure", { name: "일별 예상 비용" });
    for (const label of ["12/15", "12/18", "12/21"]) expect(within(chart).getByText(label)).toBeInTheDocument();
  });

  it("막대에 마우스를 올리거나 포커스하면 날짜와 금액이 뜬다", () => {
    render(<ClaudeUsageSection usage={{ ...mockClaudeUsage, period: "7d" }} today="2026-12-21" />);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    const bar = screen.getByRole("listitem", { name: "2026-12-20 $0.14" });
    fireEvent.mouseEnter(bar);
    expect(screen.getByRole("tooltip")).toHaveTextContent("12/20 · $0.14");
    fireEvent.mouseLeave(bar);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    fireEvent.focus(screen.getByRole("listitem", { name: "2026-12-19 $0.00" }));
    expect(screen.getByRole("tooltip")).toHaveTextContent("12/19 · $0.00");
  });

  it("불러오기 실패(null)면 한 줄 안내, 안내 문구는 그대로", () => {
    render(<ClaudeUsageSection usage={null} today="2026-12-21" />);
    expect(screen.getByText("사용량을 불러오지 못했어요")).toBeInTheDocument();
    expect(screen.getByText(/Anthropic Console/)).toBeInTheDocument();
  });
});
