import type { Metadata } from "next";
import { ProgramsContentPremium } from "./programs-content-premium";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/programs");

export default function ProgramsPage() {
  return <ProgramsContentPremium />;
}
