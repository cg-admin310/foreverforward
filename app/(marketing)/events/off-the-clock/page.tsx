import type { Metadata } from "next";
import { OtcContent } from "./otc-content";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/events/off-the-clock");

export default function OffTheClockPage() {
  return <OtcContent />;
}
