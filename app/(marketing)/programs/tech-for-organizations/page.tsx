import type { Metadata } from "next";
import { JsonLd, generateBreadcrumbSchema, generateFAQSchema } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/seo/metadata";
import { COMMUNITY_TECH, ORG_SERVICES } from "@/lib/constants";
import { TechForOrganizationsContent, type OrgFaq } from "./tech-for-organizations-content";

const PATH = "/programs/tech-for-organizations";
const HERO_IMAGE = "/images/community/tech-for-orgs.jpg";

export const metadata: Metadata = {
  title: "Tech for Organizations: IT, AI & Custom Solutions for Nonprofits",
  description:
    "Forever Forward helps nonprofits, churches, schools, and community groups power up: IT that just works, AI put to work on real tasks, custom tools built for your mission, and a team trained to use them.",
  keywords: [
    "nonprofit IT support Los Angeles",
    "church technology help",
    "AI for nonprofits",
    "custom software for nonprofits",
    "community organization tech partner",
    "Forever Forward",
    "Tech for Organizations",
  ],
  openGraph: {
    title: "Tech for Organizations: We help organizations power up. | Forever Forward",
    description:
      "IT that just works, AI put to work, and custom solutions built with you. For nonprofits, churches, schools, and community groups.",
    type: "website",
    url: PATH,
    images: [
      {
        url: HERO_IMAGE,
        width: 1200,
        height: 630,
        alt: "A nonprofit team working with a tech partner around dashboards and laptops",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tech for Organizations | Forever Forward",
    description:
      "IT that just works, AI put to work, and custom solutions built with you. For nonprofits, churches, schools, and community groups.",
    images: [HERO_IMAGE],
  },
  alternates: {
    canonical: PATH,
  },
};

// Plain data so it can feed both the FAQ section and the FAQPage schema.
const FAQS: OrgFaq[] = [
  {
    q: "What does it cost?",
    a: "Every organization is different, so we talk cost case by case once we understand what you need. We're a nonprofit too. For nonprofits, churches, and community groups, we work to find an arrangement that fits your budget.",
  },
  {
    q: "We're not a tech organization. Is that a problem?",
    a: "That's exactly who we work with. We explain everything in plain language and train your team, so you understand the tools you rely on and aren't stuck waiting on anybody.",
  },
  {
    q: "What kinds of work do you take on?",
    a: "Networks, devices, email, accounts, and security. Practical AI for grant writing, intake, scheduling, and reporting. Small apps, portals, and automations built around how your team actually works. And moving off spreadsheets and aging tools onto modern platforms.",
  },
  {
    q: "Can we partner on something for the community?",
    a: "Yes. Host a Future Tech Session for your members, congregation, or staff, or build a community tech project with us, from a youth lab to a neighborhood-wide rollout.",
  },
  {
    q: "How do we get started?",
    a: "Tell us about your organization and what's getting in the way. We'll set up a conversation and listen first, then map out what would help most.",
  },
];

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Tech for Organizations",
  serviceType: "Technology services for nonprofits and community organizations",
  description: COMMUNITY_TECH.description,
  url: `${siteConfig.url}${PATH}`,
  image: `${siteConfig.url}${HERO_IMAGE}`,
  provider: {
    "@type": "NGO",
    name: "Forever Forward Foundation",
    url: siteConfig.url,
  },
  areaServed: {
    "@type": "Place",
    name: "Greater Los Angeles",
  },
  audience: {
    "@type": "Audience",
    audienceType: "Nonprofits, churches, schools, community groups, and small organizations",
  },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Tech for Organizations services",
    itemListElement: ORG_SERVICES.map((service) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: service.name,
        description: service.description,
      },
    })),
  },
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Programs", url: "/programs" },
  { name: "Tech for Organizations", url: PATH },
]);

const faqSchema = generateFAQSchema(FAQS.map((f) => ({ question: f.q, answer: f.a })));

export default function TechForOrganizationsPage() {
  return (
    <>
      <JsonLd data={serviceSchema} />
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={faqSchema} />
      <TechForOrganizationsContent faqs={FAQS} />
    </>
  );
}
