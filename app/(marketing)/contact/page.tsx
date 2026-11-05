import type { Metadata } from "next";
import { ContactContentPremium } from "./contact-content-premium";

export const metadata: Metadata = {
  title: "Contact Us | Get in Touch",
  description:
    "Contact Forever Forward about free career training for adults, Future Tech Sessions for all ages, youth tech programs, Tech for Organizations, community events, volunteering, or partnerships. Based in Los Angeles, serving Greater LA.",
  keywords: [
    "contact Forever Forward",
    "nonprofit contact",
    "Los Angeles nonprofit",
    "free tech training Los Angeles",
    "nonprofit IT help",
    "program enrollment",
    "volunteer opportunities",
    "partnership inquiry",
    "South LA nonprofits",
  ],
  openGraph: {
    title: "Contact Forever Forward | Get in Touch",
    description:
      "Questions about programs, community events, tech help for your organization, or how to join the mission? We'd love to hear from you.",
    type: "website",
    url: "/contact",
    images: [
      {
        url: "/images/community/about-hero.jpg",
        width: 2048,
        height: 1360,
        alt: "Neighbors of all ages at a Forever Forward learning day",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Forever Forward",
    description:
      "Questions about programs, community events, tech help for your organization, or how to join the mission? We'd love to hear from you.",
    images: ["/images/community/about-hero.jpg"],
  },
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return <ContactContentPremium />;
}
