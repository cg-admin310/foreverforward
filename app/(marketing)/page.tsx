import type { Metadata } from "next";
import { HomeContentPremium } from "./home-content-premium";

const TITLE = "Forever Forward | The Future Belongs to Our Community";
const DESCRIPTION =
  "Forever Forward is a Greater Los Angeles 501(c)(3) that introduces underserved communities, Black and brown neighborhoods first, to the technologies and trades shaping tomorrow: AI, robotics, 3D printing, satellites, and more. Free training toward real credentials like CompTIA Tech+, tech help for nonprofits and community organizations, and free events for everyone.";
const SHORT =
  "We introduce our community to the technologies and trades shaping tomorrow, then train people to master them. Free for our community in Greater Los Angeles.";
const OG_IMAGE = "/images/community/home-hero.jpg";
const OG_ALT =
  "A multigenerational Black family smiling around a robot arm, laptops, and a 3D printer";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [
    "Forever Forward",
    "nonprofit Los Angeles",
    "community tech education",
    "Black community technology",
    "free tech training Los Angeles",
    "CompTIA Tech+",
    "career training",
    "workforce development",
    "AI education",
    "robotics",
    "3D printing workshops",
    "skilled trades",
    "youth tech programs",
    "nonprofit IT services",
    "tech for nonprofits",
    "community events",
  ],
  openGraph: {
    title: TITLE,
    description: SHORT,
    type: "website",
    url: "/",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: SHORT,
    images: [OG_IMAGE],
  },
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return <HomeContentPremium />;
}
