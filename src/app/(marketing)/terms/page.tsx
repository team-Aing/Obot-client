import type { Metadata } from "next";
import { PolicyPending } from "../_components/policy-pending";

export const metadata: Metadata = { title: "이용약관" };

export default function TermsPage() {
  return <PolicyPending title="이용약관" />;
}
