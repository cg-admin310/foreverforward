import type { Metadata } from "next";
import { FtContent } from "./ft-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/events/family-takeovers");

export default function FamilyTakeoversPage() {
  return <FtContent />;
}
