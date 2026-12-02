import type { Metadata } from "next";
import { ContactContentPremium } from "./contact-content-premium";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/contact");

export default function ContactPage() {
  return <ContactContentPremium />;
}
