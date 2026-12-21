import { cn } from "cn";
import type { AdminPeriod, ClaudeUsage } from "@/lib/types";

const PURPOSE_LABELS: Record<string, string> = {
  fill: "PR 생성(설정 채우기)",
  prompt_draft: "봇 프롬프트 초안",
};

// 처음 보는 용도는 받은 값 그대로
export function purposeLabel(purpose: string) {
  return PURPOSE_LABELS[purpose] ?? purpose;
}

const DAY_MS = 86_400_000;
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const PERIOD_DAYS: Record<AdminPeriod, number | null> = { "7d": 7, "30d": 30, all: null };

/** 일별 비용을 빈 날 없이 채운다 (UTC). 7d · 30d 는 마지막 날까지 그 일수, all 은 첫 기록부터 마지막 날까지.
 *  마지막 날은 today, 단 페이지를 연 채 UTC 자정이 지나 더 늦은 기록이 오면 그 날 */
export function fillDays(daily: ClaudeUsage["daily"], period: AdminPeriod, today: string) {
  const end = Math.max(dayMs(today), ...daily.map((d) => dayMs(d.day)));
  const days = PERIOD_DAYS[period];
  let start: number;
  if (days !== null) start = end - (days - 1) * DAY_MS;
  else if (daily.length > 0) start = Math.min(dayMs(daily[0].day), end);
  else return [];

  const cost = new Map(daily.map((d) => [d.day, d.estimatedCostUsd]));
  const out: { day: string; estimatedCostUsd: number }[] = [];
  for (let ms = start; ms <= end; ms += DAY_MS) {
    const day = toDay(ms);
    out.push({ day, estimatedCostUsd: cost.get(day) ?? 0 });
  }
  return out;
}

/** 이번 달 예산 대비 비율. 예산이 없거나 0 이하면 null (바 대신 금액만) */
export function budgetLevel(cost: number, budget: number | null) {
  if (budget === null || budget <= 0) return null;
  const ratio = cost / budget;
  const level: "ok" | "warn" | "danger" = ratio > 1 ? "danger" : ratio > 0.8 ? "warn" : "ok";
  return { ratio, level };
}

const usd = (n: number) => `$${n.toFixed(2)}`;
// 31만처럼 줄여서 (서비스 현황 카드와 같은 형식)
const nf = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });

const BAR_COLOR = { ok: "bg-app-accent", warn: "bg-app-warn", danger: "bg-app-danger" } as const;

const NOTICE =
  "예상 비용은 토큰 수 × 공시 단가로 계산한 값이에요. 실제 청구 금액과 남은 크레딧은 Anthropic Console(console.anthropic.com)에서 확인하세요.";

const subTitle = "mb-[10px] px-[22px] text-[15.06px] text-app-muted";
const card = "rounded-[19.16px] bg-bot-card";

export function ClaudeUsageSection({ usage, today }: { usage: ClaudeUsage | null; today: string }) {
  return (
    <section className="mt-[41px]">
      <h2 className="text-[28px] font-bold text-app-title">Claude 사용량</h2>
      {usage ? <UsageBody usage={usage} today={today} /> : <p className="mt-[19px] text-[15.06px] text-app-body">사용량을 불러오지 못했어요</p>}
      <p className="mt-[22px] text-[14.37px] text-app-muted">{NOTICE}</p>
    </section>
  );
}

function UsageBody({ usage, today }: { usage: ClaudeUsage; today: string }) {
  const cards = [
    { label: "예상 비용", value: usd(usage.estimatedCostUsd) },
    { label: "호출 수", value: `${usage.requests.toLocaleString()}회` },
    { label: "토큰", value: `입력 ${nf.format(usage.inputTokens)} / 출력 ${nf.format(usage.outputTokens)}` },
  ];
  const budget = budgetLevel(usage.month.estimatedCostUsd, usage.month.budgetUsd);
  const days = fillDays(usage.daily, usage.period, today);
  const max = Math.max(0, ...days.map((d) => d.estimatedCostUsd));

  return (
    <>
      {usage.unpricedModels.length > 0 && (
        <p className="mt-[19px] text-[15.06px] text-app-warn">단가를 모르는 모델이 있어요: {usage.unpricedModels.join(", ")}</p>
      )}

      <ul className="mt-[22px] grid gap-[15px] md:grid-cols-3">
        {cards.map((c) => (
          <li key={c.label} className={cn(card, "flex h-[145.1px] flex-col px-[24.6px] pt-[22.5px]")}>
            <span className="text-[14.37px] text-app-soft-text">{c.label}</span>
            <span className="mt-[15px] truncate text-[34.22px] font-bold text-app-text">{c.value}</span>
          </li>
        ))}
      </ul>

      <div className="mt-[22px]">
        <h3 className={subTitle}>이번 달 예산</h3>
        <div className={cn(card, "px-[22px] py-[22px]")}>
          {budget ? (
            <>
              <div className="flex justify-between text-[15.06px] text-app-body">
                <span>
                  {usd(usage.month.estimatedCostUsd)} / {usd(usage.month.budgetUsd!)}
                </span>
                <span>{Math.round(budget.ratio * 100)}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="이번 달 예산 사용률"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(budget.ratio * 100)}
                className="mt-[12px] h-[10px] overflow-hidden rounded-full bg-app-soft"
              >
                <div className={cn("h-full rounded-full", BAR_COLOR[budget.level])} style={{ width: `${Math.min(budget.ratio, 1) * 100}%` }} />
              </div>
            </>
          ) : (
            <p className="text-[15.06px] text-app-body">이번 달 예상 비용 {usd(usage.month.estimatedCostUsd)}</p>
          )}
        </div>
      </div>

      <div className="mt-[22px] grid gap-[22px] lg:grid-cols-2">
        <section>
          <h3 className={subTitle}>일별 예상 비용</h3>
          <div className={cn(card, "px-[22px] py-[22px]")}>
            {usage.daily.length === 0 ? (
              <p className="py-8 text-[14.37px] text-app-muted">이 기간에 사용한 기록이 없어요</p>
            ) : (
              <div className="overflow-x-auto">
                <p className="mb-[8px] text-[13px] text-app-muted">최대 {usd(max)}</p>
                <ul className="flex h-[160px] min-w-full items-end gap-[3px]" aria-label="일별 예상 비용">
                  {days.map((d) => (
                    <li
                      key={d.day}
                      title={`${d.day} ${usd(d.estimatedCostUsd)}`}
                      className="flex h-full min-w-[6px] flex-1 items-end"
                    >
                      <span className="sr-only">{`${d.day} ${usd(d.estimatedCostUsd)}`}</span>
                      <div
                        className="w-full rounded-t-[3px] bg-app-accent"
                        style={{ height: max > 0 ? `${(d.estimatedCostUsd / max) * 100}%` : 0 }}
                      />
                    </li>
                  ))}
                </ul>
                <div className="mt-[8px] flex justify-between text-[13px] text-app-muted">
                  <span>{days[0].day}</span>
                  <span>{days[days.length - 1].day}</span>
                </div>
              </div>
            )}
          </div>
        </section>

        <section>
          <h3 className={subTitle}>용도별</h3>
          <div className={cn(card, "overflow-x-auto px-[22px] py-[10px]")}>
            <table className="w-full text-left text-[14.37px]">
              <thead className="text-app-muted">
                <tr className="border-b border-app-divider">
                  <th className="py-[12px] font-normal">용도</th>
                  <th className="py-[12px] text-right font-normal">호출 수</th>
                  <th className="py-[12px] text-right font-normal">입력</th>
                  <th className="py-[12px] text-right font-normal">출력</th>
                  <th className="py-[12px] text-right font-normal">예상 비용</th>
                </tr>
              </thead>
              <tbody className="text-app-text">
                {usage.byPurpose.map((p) => (
                  <tr key={p.purpose} className="border-b border-app-divider last:border-b-0">
                    <td className="py-[14px]">{purposeLabel(p.purpose)}</td>
                    <td className="py-[14px] text-right">{p.requests.toLocaleString()}</td>
                    <td className="py-[14px] text-right">{p.inputTokens.toLocaleString()}</td>
                    <td className="py-[14px] text-right">{p.outputTokens.toLocaleString()}</td>
                    <td className="py-[14px] text-right">{usd(p.estimatedCostUsd)}</td>
                  </tr>
                ))}
                {usage.byPurpose.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-app-muted">
                      이 기간에 사용한 기록이 없어요
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
