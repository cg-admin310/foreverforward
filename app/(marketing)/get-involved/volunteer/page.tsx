import type { Metadata } from "next";
import { VolunteerContent } from "./volunteer-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-involved/volunteer");

export default function VolunteerPage() {
  return <VolunteerContent />;
}
