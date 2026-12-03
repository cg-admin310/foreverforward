import type { Metadata } from "next";
import { PartnerContent } from "./partner-content";
import { partnershipTypeFromInterest } from "./interest";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-involved/partner");

// `?interest=session` (also class, refer, courses) preselects that choice in the
// form. Unknown values leave it blank.
export default async function PartnerPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const initialType = partnershipTypeFromInterest((await searchParams).interest);
  return <PartnerContent initialType={initialType} />;
}
