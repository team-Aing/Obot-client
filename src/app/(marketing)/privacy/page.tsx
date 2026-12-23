import type { Metadata } from "next";
import { PolicyDocument } from "../_components/policy-document";
import { PRIVACY } from "./content";

export const metadata: Metadata = { title: "개인정보 처리방침" };

export default function PrivacyPage() {
  return <PolicyDocument text={PRIVACY} />;
}
