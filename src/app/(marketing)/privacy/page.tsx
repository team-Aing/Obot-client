import type { Metadata } from "next";
import { PolicyPending } from "../_components/policy-pending";

export const metadata: Metadata = { title: "개인정보 처리방침" };

export default function PrivacyPage() {
  return <PolicyPending title="개인정보 처리방침" />;
}
