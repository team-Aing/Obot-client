"use client";

import { useRef, useState } from "react";
import { cn } from "cn";
import { getAdminStats, getClaudeUsage } from "@/lib/api/admin";
import { TimeAgo } from "@/components/time-ago";
import type { AdminPeriod, AdminStats, ClaudeUsage } from "@/lib/types";
import { ClaudeUsageSection } from "./claude-usage";

const PERIODS: { value: AdminPeriod; label: string; caption: string }[] = [
  { value: "7d", label: "7일", caption: "최근 7일 기준이에요." },
  { value: "30d", label: "30일", caption: "최근 30일 기준이에요." },
  { value: "all", label: "전체", caption: "전체 누적 기준이에요." },
];

// 128만처럼 줄여서 카드 폭을 넘지 않게
const nf = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });

export function AdminDashboard({
  initialStats,
  initialUsage,
  today,
}: {
  initialStats: AdminStats;
  initialUsage: ClaudeUsage | null; // null = 불러오지 못함
  today: string; // UTC YYYY-MM-DD (일별 차트의 마지막 날)
}) {
  const [period, setPeriod] = useState<AdminPeriod>("all");
  const [stats, setStats] = useState(initialStats);
  const [usage, setUsage] = useState(initialUsage);
  const latest = useRef(0);

  // 현황과 사용량을 같은 기간으로 같이 받는다. 늦게 온 이전 기간 응답은 버린다
  async function choose(next: AdminPeriod) {
    setPeriod(next);
    const request = ++latest.current;
    const [nextStats, nextUsage] = await Promise.allSettled([getAdminStats(next), getClaudeUsage(next)]);
    if (request !== latest.current) return;
    if (nextStats.status === "fulfilled") setStats(nextStats.value);
    setUsage(nextUsage.status === "fulfilled" ? nextUsage.value : null);
  }

  const cards = [
    { label: "가입자", value: stats.userCount, unit: "명" },
    { label: "데이터", value: stats.ragCount, unit: "개" },
    { label: "문서", value: stats.documentCount, unit: "개" },
    { label: "봇", value: stats.botCount, unit: "개" },
    { label: "PR", value: stats.prCount, unit: "건" },
    { label: "임베딩 사용량", value: stats.embedTokenCount, unit: "토큰" },
  ];
  const empty = cards.every((c) => c.value === 0) && stats.recentRags.length === 0 && stats.recentBots.length === 0;

  return (
    <div className="mx-auto w-full max-w-[1292px] px-4 pt-[78px] pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[46.54px] font-bold text-app-title">서비스 현황</h1>
          <p className="mt-[19px] text-[19.16px] text-app-body">{PERIODS.find((p) => p.value === period)?.caption}</p>
        </div>
        <div role="radiogroup" aria-label="기간" className="mb-[-6px] flex h-[36.96px] items-center rounded-full bg-admin-seg p-[2.7px]">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={period === p.value}
              onClick={() => choose(p.value)}
              className={cn(
                "h-[31.48px] min-w-[56.12px] rounded-full px-3 text-[15.06px]",
                period === p.value ? "bg-app-raised font-bold text-app-text" : "text-app-body",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {empty ? (
        <p className="mt-[78px] text-4xl font-semibold text-app-body">아직 현황이 없어요</p>
      ) : (
        <>
          <ul className="mt-[42px] grid grid-cols-2 gap-[15px] md:grid-cols-3 xl:grid-cols-6">
            {cards.map((c) => (
              <li key={c.label} className="flex h-[145.1px] flex-col rounded-[19.16px] bg-bot-card px-[24.6px] pt-[22.5px]">
                <span className="text-[14.37px] text-app-soft-text">{c.label}</span>
                <span className="mt-[15px] truncate text-[34.22px] font-bold text-app-text">{nf.format(c.value)}</span>
                <span className="mt-[10px] text-[13px] text-app-body">{c.unit}</span>
              </li>
            ))}
          </ul>

          <div className="mt-[41px] grid gap-[22px] lg:grid-cols-2">
            <RecentList
              title="최근 만든 데이터"
              rows={stats.recentRags.map((r) => ({
                id: r.id,
                name: r.name,
                meta: `${r.owner} · 문서 ${r.documentCount}개 · ${r.embedding === "obot" ? "OBot 임베딩" : "내 임베딩"}`,
                createdAt: r.createdAt,
              }))}
            />
            <RecentList
              title="최근 만든 봇"
              rows={stats.recentBots.map((b) => ({
                id: b.id,
                name: b.name,
                meta: `${b.owner} · ${b.ragName} 연결`,
                createdAt: b.createdAt,
              }))}
            />
          </div>
        </>
      )}

      {/* 현황이 비어도 사용량은 따로 보여 준다 */}
      <ClaudeUsageSection usage={usage} today={today} />
    </div>
  );
}

function RecentList({
  title,
  rows,
}: {
  title: string;
  rows: { id: string; name: string; meta: string; createdAt: string }[];
}) {
  return (
    <section>
      <h2 className="mb-[10px] px-[22px] text-[15.06px] text-app-muted">{title}</h2>
      {/* 5줄 반 높이: 다음 줄이 살짝 보여서 더 내릴 수 있는 걸 안다 */}
      <div
        role="region"
        aria-label={title}
        tabIndex={0}
        className="max-h-[523px] min-h-[377.8px] overflow-y-auto rounded-[19.16px] bg-bot-card outline-none focus-visible:ring-[1.5px] focus-visible:ring-app-btn"
      >
        <ul className="px-[22px]">
          {rows.map((row) => (
            <li key={row.id} className="flex h-[95.1px] items-center gap-4 border-b border-app-divider last:border-b-0">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17.11px] text-app-text">{row.name}</p>
                <p className="mt-[9px] truncate text-[14.37px] text-app-body">{row.meta}</p>
              </div>
              <span className="shrink-0 text-[14.37px] text-app-muted"><TimeAgo date={row.createdAt} /></span>
            </li>
          ))}
          {rows.length === 0 && <li className="py-8 text-[14.37px] text-app-muted">이 기간에 만든 것이 없어요</li>}
        </ul>
      </div>
    </section>
  );
}
