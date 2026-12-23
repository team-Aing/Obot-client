"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { ADMIN_REASON_MAX, getAdminUsers, suspendUser, unsuspendUser, type AdminUserFilter } from "@/lib/api/admin";
import type { AdminPage, AdminUser } from "@/lib/types";
import { Chip, ManagePage, ManageRow, RowButton, useManageList, type Confirm } from "./manage";

// 서버와 브라우저가 같은 날짜를 그리도록 한국 시간으로 고정한다
const joined = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" });

export function AdminUsers({ initial, suspendedCount }: { initial: AdminPage<AdminUser>; suspendedCount: number }) {
  const list = useManageList<AdminUser, AdminUserFilter>(initial, getAdminUsers, "all");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  // 이 화면에서 정지하거나 푼 만큼 더한다. 새 목록을 받으면 다시 0부터
  const [changed, setChanged] = useState({ from: initial, by: 0 });
  const suspended = suspendedCount + (changed.from === initial ? changed.by : 0);

  const mark = (user: AdminUser, reason: string | null) => {
    list.update((u) => u.userId === user.userId, { suspendedAt: reason === null ? null : new Date().toISOString(), suspendedReason: reason });
    setChanged((prev) => ({ from: initial, by: (prev.from === initial ? prev.by : 0) + (reason === null ? -1 : 1) }));
  };

  const askSuspend = (user: AdminUser) =>
    setConfirm({
      title: `${user.login ?? user.name} 님을 정지할까요?`,
      description: "바로 OBot을 쓸 수 없어요. OBot 키를 쓰는 봇도 멈춰요. 봇과 데이터는 지워지지 않고, 정지를 풀면 그대로 돌아와요.",
      label: "정지하는 이유 (사용자에게 보여요)",
      maxLength: ADMIN_REASON_MAX,
      action: "정지",
      done: "정지했어요",
      run: async (reason) => {
        await suspendUser(user.userId, reason);
        mark(user, reason);
      },
    });

  const askUnsuspend = (user: AdminUser) =>
    setConfirm({
      title: `${user.login ?? user.name} 님의 정지를 풀까요?`,
      description: "다시 OBot을 쓸 수 있고, 멈췄던 키도 바로 작동해요.",
      action: "정지 해제",
      calm: true,
      done: "정지를 풀었어요",
      run: async () => {
        await unsuspendUser(user.userId);
        mark(user, null);
      },
    });

  return (
    <ManagePage
      title="사용자"
      caption={`${initial.total}명 중 ${suspended}명이 정지됐어요.`}
      searchLabel="GitHub 아이디로 찾기"
      filters={[
        { value: "all", label: "전체" },
        { value: "active", label: "정상" },
        { value: "suspended", label: "정지" },
      ]}
      list={list}
      empty="찾는 사용자가 없어요"
      confirm={confirm}
      onConfirmClose={() => setConfirm(null)}
    >
      {(user) => (
        <ManageRow
          key={user.userId}
          lead={<Avatar name={user.login ?? user.name} url={user.avatarUrl ?? undefined} className="size-8 text-sm" />}
          name={user.login ?? user.name}
          chips={
            <>
              {user.role === "admin" && <Chip tone="ok">관리자</Chip>}
              {user.suspendedAt && <Chip tone="bad">정지됨</Chip>}
            </>
          }
          meta={`봇 ${user.botCount}개 · 데이터 ${user.ragCount}개 · ${joined.format(new Date(user.createdAt))} 가입`}
          note={user.suspendedReason}
          right={
            user.role === "admin" ? null : user.suspendedAt ? (
              <RowButton onClick={() => askUnsuspend(user)}>정지 해제</RowButton>
            ) : (
              <RowButton red onClick={() => askSuspend(user)}>
                정지
              </RowButton>
            )
          }
        />
      )}
    </ManagePage>
  );
}
