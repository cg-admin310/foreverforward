import type { Metadata } from "next";
import { Suspense } from "react";
import { DonateContent } from "./donate-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-involved/donate");

export default function DonatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <DonateContent />
    </Suspense>
  );
}
