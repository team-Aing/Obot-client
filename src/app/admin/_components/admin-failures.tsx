"use client";

import { TimeAgo } from "@/components/time-ago";
import { getAdminFailures, type AdminFailureFilter } from "@/lib/api/admin";
import type { AdminFailure, AdminPage } from "@/lib/types";
import { Chip, ManagePage, ManageRow, useManageList } from "./manage";

const KIND: Record<AdminFailure["kind"], string> = { upload: "업로드", embedding: "임베딩", pull_request: "PR 생성" };

export function AdminFailures({ initial }: { initial: AdminPage<AdminFailure> }) {
  const list = useManageList<AdminFailure, AdminFailureFilter>(initial, getAdminFailures, "all");
  return (
    <ManagePage
      title="실패 기록"
      caption="업로드, 임베딩, PR 생성에서 난 오류를 90일 동안 보관해요."
      searchLabel="사용자나 이유로 찾기"
      filters={[
        { value: "all", label: "전체" },
        { value: "upload", label: KIND.upload },
        { value: "embedding", label: KIND.embedding },
        { value: "pull_request", label: KIND.pull_request },
      ]}
      list={list}
      empty="실패한 기록이 없어요"
    >
      {(failure) => (
        <ManageRow
          key={failure.failureId}
          name={failure.message}
          chips={<Chip tone="warn">{KIND[failure.kind] ?? failure.kind}</Chip>}
          meta={[failure.user, failure.target, failure.code].filter(Boolean).join(" · ")}
          right={
            <span className="shrink-0 text-sm text-app-muted">
              <TimeAgo date={failure.createdAt} />
            </span>
          }
        />
      )}
    </ManagePage>
  );
}
