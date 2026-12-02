import type { Metadata } from "next";
import { PartnerContent } from "./partner-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-involved/partner");

export default function PartnerPage() {
  return <PartnerContent />;
}
