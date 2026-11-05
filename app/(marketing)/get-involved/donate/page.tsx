import type { Metadata } from "next";
import { Suspense } from "react";
import { DonateContent } from "./donate-content";

export const metadata: Metadata = {
  title: "Donate | Fund the Future You Want to See",
  description:
    "Your donation to Forever Forward puts real technology in real hands: free tech and trades training for adults, robotics and 3D printing for kids, and community events and Future Tech Sessions across Greater Los Angeles.",
  keywords: [
    "donate to nonprofit",
    "support Black and brown communities",
    "sponsor career training",
    "sponsor robotics kit",
    "Los Angeles nonprofit donation",
    "tech education donation",
    "charitable giving",
    "tax deductible donation",
  ],
  openGraph: {
    title: "Donate to Forever Forward",
    description:
      "Sponsor an adult's certification exam, a kid's robotics kit, or a community movie night. Every dollar moves the community forward.",
    type: "website",
    url: "/get-involved/donate",
  },
  twitter: {
    card: "summary",
    title: "Donate to Forever Forward",
    description:
      "Fund career training for adults, future tech for kids, and community events in Los Angeles.",
  },
  alternates: {
    canonical: "/get-involved/donate",
  },
};

export default function DonatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <DonateContent />
    </Suspense>
  );
}
