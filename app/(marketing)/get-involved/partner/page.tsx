import type { Metadata } from "next";
import { PartnerContent } from "./partner-content";

export const metadata: Metadata = {
  title: "Partner With Us | Join Forces on the Mission",
  description:
    "Partner with Forever Forward: nonprofits, churches, and schools get IT and AI help through Tech for Organizations and host Future Tech Sessions; employers hire graduates and host facility visits; sponsors fund training cohorts and community events across Greater Los Angeles.",
  keywords: [
    "nonprofit partnership",
    "nonprofit IT help",
    "AI for nonprofits",
    "community tech partner",
    "hire workforce program graduates",
    "sponsor a training cohort",
    "Future Tech Sessions",
    "school STEM workshops",
  ],
  openGraph: {
    title: "Join Forces with Forever Forward",
    description:
      "Organizations, employers, sponsors, and schools, joining forces so the whole community levels up.",
    type: "website",
    url: "/get-involved/partner",
  },
  twitter: {
    card: "summary",
    title: "Join Forces with Forever Forward",
    description:
      "IT and AI help for organizations, Future Tech Sessions, cohort sponsorship, and hiring partnerships.",
  },
  alternates: {
    canonical: "/get-involved/partner",
  },
};

export default function PartnerPage() {
  return <PartnerContent />;
}
