import type { Metadata } from "next";
import { ProgramsContentPremium } from "./programs-content-premium";

const DESCRIPTION =
  "Find your way forward. Free career training toward a CompTIA Tech+ with the skilled trades coming next, hands-on Future Tech sessions on AI, robots, and 3D printing, Tech-Ready Youth programs, tech help for nonprofits and community groups, and Making Moments events across Greater Los Angeles.";

const SHARE_DESCRIPTION =
  "Five pillars for the whole community: Career Forward, Future Tech, Tech-Ready Youth, Tech for Organizations, and Making Moments. Find the one that fits you.";

export const metadata: Metadata = {
  title: "Programs",
  description: DESCRIPTION,
  keywords: [
    "free tech training Los Angeles",
    "CompTIA Tech+ training",
    "career training for adults",
    "skilled trades training Los Angeles",
    "AI classes for adults",
    "future tech community sessions",
    "youth robotics program",
    "3D printing workshops kids",
    "nonprofit IT help",
    "community events Los Angeles",
    "Father Forward",
    "Tech-Ready Youth",
  ],
  openGraph: {
    title: "Programs | Forever Forward",
    description: SHARE_DESCRIPTION,
    type: "website",
    url: "/programs",
    images: [
      {
        url: "/images/community/career-forward.jpg",
        width: 2048,
        height: 1360,
        alt: "Black and brown adults, women and men, in hands-on IT training with Forever Forward",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Programs | Forever Forward",
    description: SHARE_DESCRIPTION,
    images: ["/images/community/career-forward.jpg"],
  },
  alternates: {
    canonical: "/programs",
  },
};

export default function ProgramsPage() {
  return <ProgramsContentPremium />;
}
