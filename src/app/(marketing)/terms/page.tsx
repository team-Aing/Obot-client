import type { Metadata } from "next";
import { PolicyDocument } from "../_components/policy-document";
import { TERMS } from "./content";

export const metadata: Metadata = { title: "이용약관" };

export default function TermsPage() {
  return <PolicyDocument text={TERMS} />;
}
