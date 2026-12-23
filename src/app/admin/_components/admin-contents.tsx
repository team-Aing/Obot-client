"use client";

import { useState } from "react";
import { deleteAdminContent, getAdminContents, type AdminContentFilter } from "@/lib/api/admin";
import type { AdminContent, AdminPage } from "@/lib/types";
import { Chip, ManagePage, ManageRow, RowButton, useManageList, type Confirm } from "./manage";

const UNNAMED = "이름 없는 데이터"; // 이름을 정하기 전의 데이터. 삭제 확인에도 이 문구를 입력한다

const STATUS: Record<string, { label: string; tone?: "ok" | "bad" | "warn" | "done" }> = {
  draft: { label: "작성 중" },
  pr_open: { label: "PR 열림", tone: "ok" },
  changes_pending: { label: "변경 PR 대기", tone: "warn" },
  modified: { label: "수정됨", tone: "warn" },
  merged: { label: "머지됨", tone: "done" },
  failed: { label: "실패", tone: "bad" },
};

export function AdminContents({ initial }: { initial: AdminPage<AdminContent> }) {
  const list = useManageList<AdminContent, AdminContentFilter>(initial, getAdminContents, "all");
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  function askDelete(item: AdminContent) {
    const isBot = item.type === "bot";
    const name = item.name ?? UNNAMED;
    const notes = [
      "OBot에서 지워지고 되돌릴 수 없어요.",
      isBot && item.deletesData && "마지막 봇이라 데이터도 함께 지워져요.",
      !isBot && (item.botCount ?? 0) > 0 && `연결된 봇 ${item.botCount}개도 함께 지워져요.`,
      "이미 머지된 코드는 사용자 레포에 남아 있어요.",
    ].filter((note): note is string => Boolean(note));
    setConfirm({
      title: item.name === null ? `${UNNAMED}를 삭제할까요?` : `${name} ${isBot ? "봇을" : "데이터를"} 삭제할까요?`,
      description: notes.map((note) => (
        <span key={note} className="block">
          {note}
        </span>
      )),
      label: (
        <>
          확인을 위해 <b className="text-app-text">{name}</b> 입력
        </>
      ),
      mustMatch: name,
      action: "삭제",
      done: "삭제했어요",
      run: async () => {
        await deleteAdminContent(item.type, item.id, isBot && item.deletesData);
        await list.reload(); // 연결된 봇이나 데이터도 함께 지워질 수 있어 다시 받는다
      },
    });
  }

  return (
    <ManagePage
      title="봇 · 데이터"
      caption="문제가 있는 봇이나 데이터를 OBot에서 지울 수 있어요."
      searchLabel="이름이나 만든 사람으로 찾기"
      filters={[
        { value: "all", label: "전체" },
        { value: "bot", label: "봇" },
        { value: "rag", label: "데이터" },
      ]}
      list={list}
      empty="찾는 항목이 없어요"
      confirm={confirm}
      onConfirmClose={() => setConfirm(null)}
    >
      {(item) => (
        <ManageRow
          key={`${item.type}-${item.id}`}
          name={item.name ?? UNNAMED}
          chips={
            <>
              <Chip>{item.type === "bot" ? "봇" : "데이터"}</Chip>
              <Chip tone={STATUS[item.status]?.tone}>{STATUS[item.status]?.label ?? item.status}</Chip>
            </>
          }
          meta={`${item.user} · ${item.type === "bot" ? (item.ragName ?? UNNAMED) : `문서 ${item.documentCount ?? 0}개 · 봇 ${item.botCount ?? 0}개`}`}
          right={
            <RowButton red onClick={() => askDelete(item)}>
              삭제
            </RowButton>
          }
        />
      )}
    </ManagePage>
  );
}
