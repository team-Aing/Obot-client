import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { getRags } from "@/lib/api/rag";
import { ragStatusBadge, type StatusTone } from "@/lib/status";
import type { Rag } from "@/lib/types";

export const metadata: Metadata = { title: "나의 RAG" };

const STATUS_STYLE: Record<StatusTone, string> = {
  purple: "bg-app-purple-soft text-app-purple",
  green: "bg-app-green-soft text-app-green",
  amber: "bg-app-amber-soft text-app-amber",
  red: "bg-app-danger-soft text-app-danger",
  gray: "bg-app-soft text-app-body",
};

function statusLabel(rag: Rag) {
  return ragStatusBadge(rag).label;
}

const EMBEDDING_LABEL = { obot: "OBot 임베딩", user: "내 임베딩" } as const;

// 데이터는 따로 만들지 않고 봇을 만들면서 넣는다
const STEPS = ["봇 만들기", "임베딩 고르기", "문서 올리기", "PR 받기"];

// Figma "나의 래그" · "나의 RAG · 처음". 봇을 만들면서 넣은 데이터를 모아 본다
export default async function RagsPage() {
  const rags = await getRags();
  const documentCount = rags.reduce((sum, rag) => sum + (rag.documentCount ?? rag.documents.length), 0);

  return (
    <div className="mx-auto w-full max-w-[1022px] px-4 pt-[61px] pb-20 leading-[1.2]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[44px] font-bold text-app-title">나의 RAG</h1>
          <p className="mt-[23.5px] text-base text-app-muted">
            RAG {rags.length}개 · 문서 {documentCount}개
          </p>
        </div>
        {rags.length > 0 && <CreateRagButton className="mb-[-1.5px]" />}
      </div>

      {rags.length === 0 ? (
        <section className="mt-9 flex flex-col items-center gap-5 rounded-[16px] bg-app-surface px-10 pt-16 pb-14 text-center">
          <span className="flex size-[60px] items-center justify-center rounded-full bg-app-icon-bg">
            <Image unoptimized src="/icons/db.svg" alt="" width={23.1} height={25.43} />
          </span>
          <div className="flex flex-col gap-2">
            <h2 className="text-[22px] leading-[1.4] font-bold tracking-[-0.22px] text-app-text">
              아직 만든 RAG가 없어요
            </h2>
            <p className="text-[15px] leading-[1.6] text-app-muted">
              봇을 만들 때 넣은 문서가 여기에 모여요.
              <br />
              봇을 만들면서 데이터 파일을 올리면 검색 인덱스를 만들어 내 레포에 PR로 보내 드려요.
            </p>
          </div>
          <CreateRagButton />
          <ol className="flex flex-wrap items-center justify-center gap-2">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-center gap-2">
                {i > 0 && (
                  <span className="flex size-[14px] items-center justify-center" aria-hidden>
                    <Image unoptimized src="/icons/chevron-right-sm.svg" alt="" width={4.67} height={8.17} />
                  </span>
                )}
                <span className="flex items-center gap-2 rounded-full bg-canvas py-2 pr-[14px] pl-[10px]">
                  <span className="flex size-5 items-center justify-center rounded-[10px] bg-app-raised text-[11px] leading-[1.4] font-bold text-app-soft-text">
                    {i + 1}
                  </span>
                  <span className="text-[13px] leading-[1.4] font-medium text-app-soft-text">
                    {step}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <ul className="mt-9 rounded-[20px] bg-app-surface px-6">
          {rags.map((rag) => (
            <li key={rag.id} className="border-b-[1.25px] border-app-divider last:border-b-0">
              <Link
                href={`/rags/${rag.id}`}
                className="flex items-center gap-[17px] py-[34px] pl-px pr-[3px]"
              >
                <span className="flex h-[52.5px] w-[53.75px] shrink-0 flex-col items-center justify-center rounded-[10px] bg-app-soft">
                  <span className="text-xl leading-none font-bold text-app-title">
                    {rag.documentCount ?? rag.documents.length}
                  </span>
                  <span className="mt-[5px] text-[10px] leading-none text-app-muted">문서</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[18.75px] font-bold text-app-text">
                    {rag.name}
                  </span>
                  <span className="mt-[7px] block truncate text-[15px] text-app-muted">
                    {EMBEDDING_LABEL[rag.embedding]} · {rag.repo}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex h-[27.5px] shrink-0 items-center rounded-full px-[13.75px] text-xs font-semibold",
                    STATUS_STYLE[ragStatusBadge(rag).tone],
                  )}
                >
                  {statusLabel(rag)}
                </span>
                <Image unoptimized
                  src="/icons/chevron-right.svg"
                  alt=""
                  width={8.68}
                  height={16.8}
                  className="ml-[19px] shrink-0"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CreateRagButton({ className }: { className?: string }) {
  return (
    <Link
      href="/bots/new/input"
      className={cn(
        "flex h-[50px] items-center justify-center gap-2 rounded-full bg-app-btn px-[26px] text-base leading-[1.4] font-semibold text-white",
        className,
      )}
    >
      <Image unoptimized src="/icons/plus-white.svg" alt="" width={16} height={16} className="p-[2.67px]" />
      봇 만들기
    </Link>
  );
}
