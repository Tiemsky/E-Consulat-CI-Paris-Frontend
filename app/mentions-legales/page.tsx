import type { Metadata } from "next";
import { LegalNotice } from "@/components/shared/legal-notice";

export const metadata: Metadata = { title: "Mentions légales - e-Consulat Paris" };

export default function LegalNoticePage() {
  return <LegalNotice />;
}
