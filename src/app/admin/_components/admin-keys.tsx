"use client";

import { useState } from "react";
import { TimeAgo } from "@/components/time-ago";
import { ADMIN_REASON_MAX, getAdminKeys, revokeAdminKey, type AdminKeyFilter } from "@/lib/api/admin";
import type { AdminKey, AdminPage } from "@/lib/types";
import { Chip, ManagePage, ManageRow, RowButton, useManageList, type Confirm } from "./manage";

const UNNAMED = "이름 없는 데이터";

export function AdminKeys({ initial }: { initial: AdminPage<AdminKey> }) {
  const list = useManageList<AdminKey, AdminKeyFilter>(initial, getAdminKeys, "all");
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const askRevoke = (key: AdminKey) =>
    setConfirm({
      title: "이 키를 폐기할까요?",
      description: `${key.user} 님이 “${key.ragName ?? UNNAMED}”로 만든 봇이 바로 멈춰요. 되돌릴 수 없고, 사용자가 새 키를 발급해 서버에 넣어야 다시 작동해요.`,
      label: "폐기하는 이유",
      maxLength: ADMIN_REASON_MAX,
      action: "폐기",
      done: "키를 폐기했어요",
      run: async (reason) => {
        await revokeAdminKey(key.keyId, reason);
        list.update((k) => k.keyId === key.keyId, { revokedAt: new Date().toISOString() });
      },
    });

  return (
    <ManagePage
      title="키"
      caption="OBot이 발급한 키예요. 전체 값은 관리자도 볼 수 없어요."
      searchLabel="키 앞자리, 사용자, 데이터로 찾기"
      filters={[
        { value: "all", label: "전체" },
        { value: "embed", label: "임베딩" },
        { value: "llm", label: "LLM" },
      ]}
      list={list}
      empty="찾는 키가 없어요"
      confirm={confirm}
      onConfirmClose={() => setConfirm(null)}
    >
      {(key) => (
        <ManageRow
          key={key.keyId}
          name={<span className="font-mono text-[15px]">{key.prefix}••••••••</span>}
          chips={
            <>
              <Chip>{key.kind === "embed" ? "임베딩" : "LLM"}</Chip>
              {key.revokedAt && <Chip tone="bad">폐기됨</Chip>}
            </>
          }
          meta={
            <>
              {key.user} · {key.ragName ?? UNNAMED} ·{" "}
              {key.lastUsedAt ? (
                <>
                  마지막 사용 <TimeAgo date={key.lastUsedAt} />
                </>
              ) : (
                "아직 쓴 적 없음"
              )}
            </>
          }
          right={
            key.revokedAt ? null : (
              <RowButton red onClick={() => askRevoke(key)}>
                폐기
              </RowButton>
            )
          }
        />
      )}
    </ManagePage>
  );
}
