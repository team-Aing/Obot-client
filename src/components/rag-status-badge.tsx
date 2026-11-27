import { Badge } from "@/components/ui/badge";
import type { RagStatus } from "@/lib/types";

const LABEL: Record<RagStatus, string> = {
  open: "Open",
  replaced: "교체됨",
  merged: "PR 머지됨",
};

export function RagStatusBadge({ status }: { status: RagStatus }) {
  return <Badge variant={status}>{LABEL[status]}</Badge>;
}
