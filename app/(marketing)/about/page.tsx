import type { Metadata } from "next";
import { AboutContentPremium } from "./about-content-premium";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/about");

export default function AboutPage() {
  return <AboutContentPremium />;
}
