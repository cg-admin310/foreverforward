import type { Metadata } from "next";
import { OtcContent } from "./otc-content";

export const metadata: Metadata = {
  title: "Off the Clock",
  description:
    "Grown-folks outings from Forever Forward for moms, dads, and adults: fishing trips, golf, range days, and game nights. No pressure, no agenda. Good company, a few new skills, and grown-folks time on the calendar across Greater Los Angeles.",
  keywords: [
    "Off the Clock",
    "adult community events Los Angeles",
    "grown folks events LA",
    "events for parents Los Angeles",
    "fishing trips Los Angeles",
    "range day events",
    "game night Los Angeles",
    "Forever Forward events",
    "Making Moments",
  ],
  openGraph: {
    title: "Off the Clock | Forever Forward",
    description:
      "Grown-folks time for moms, dads, and adults. Fishing, golf, range days, and game nights. No pressure. No agenda.",
    type: "website",
    url: "/events/off-the-clock",
    images: [
      {
        url: "/images/events/otc-hero.jpg",
        width: 1200,
        height: 630,
        alt: "Friends fishing off a pier at golden hour, laughing together",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Off the Clock | Forever Forward",
    description:
      "Grown-folks time for moms, dads, and adults. Fishing, golf, range days, and game nights. No pressure. No agenda.",
    images: ["/images/events/otc-hero.jpg"],
  },
  alternates: {
    canonical: "/events/off-the-clock",
  },
};

export default function OffTheClockPage() {
  return <OtcContent />;
}
