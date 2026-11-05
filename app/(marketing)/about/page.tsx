import type { Metadata } from "next";
import { AboutContentPremium } from "./about-content-premium";

const DESCRIPTION =
  "Forever Forward is a Los Angeles 501(c)(3) founded in 2023 by Thomas \"TJ\" Wilform, a father from Compton who built data centers for a living. It started with fathers. Now we introduce the whole community, Black and brown neighborhoods first, to the technologies and trades shaping tomorrow, and train people to use them.";

const SHARE_DESCRIPTION =
  "We started with fathers. Now we open doors for everyone: mothers, fathers, elders, families, kids, and the organizations that serve them. Meet the LA nonprofit putting tomorrow's technology in our community's hands.";

export const metadata: Metadata = {
  title: "Our Mission",
  description: DESCRIPTION,
  keywords: [
    "Forever Forward about",
    "TJ Wilform",
    "Los Angeles nonprofit",
    "community technology nonprofit",
    "Black community tech education",
    "tech training Black and brown communities",
    "free career training Los Angeles",
    "future technology education",
    "nonprofit IT help Los Angeles",
    "Father Forward",
  ],
  openGraph: {
    title: "Our Mission | Forever Forward",
    description: SHARE_DESCRIPTION,
    type: "website",
    url: "/about",
    images: [
      {
        url: "/images/community/about-hero.jpg",
        width: 2048,
        height: 1360,
        alt: "A lively Saturday learning day at a neighborhood tech hub, with people of all ages learning together",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Our Mission | Forever Forward",
    description: SHARE_DESCRIPTION,
    images: ["/images/community/about-hero.jpg"],
  },
  alternates: {
    canonical: "/about",
  },
};

export default function AboutPage() {
  return <AboutContentPremium />;
}
