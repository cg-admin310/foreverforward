import type { Metadata } from "next";
import { JsonLd, generateBreadcrumbSchema, generateFAQSchema } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/seo/metadata";
import { COMMUNITY_TECH, ORG_SERVICES } from "@/lib/constants";
import { TechForOrganizationsContent, type OrgFaq } from "./tech-for-organizations-content";

const PATH = "/programs/tech-for-organizations";
const HERO_IMAGE = "/images/community/tech-for-orgs.jpg";

export const metadata: Metadata = {
  title: "AI and tech help for local organizations and businesses",
  description:
    "Bring Forever Forward one task that eats your week. We build the fix with your team, put AI to work where it saves real hours, and leave you able to run it. For nonprofits, churches, schools, community groups and small businesses in Los Angeles.",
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
    title: "AI and tech help for local organizations and businesses | Forever Forward",
    description:
      "One real task, built with your team, often with AI doing the heavy lifting. For nonprofits, churches, schools, community groups and small businesses.",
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
    title: "AI and tech help for local organizations | Forever Forward",
    description:
      "One real task, built with your team, often with AI doing the heavy lifting. For nonprofits, churches, schools, community groups and small businesses.",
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
    a: "A first conversation, our online courses for your members, and Future Tech Sessions are free. Websites, member systems, custom tools and ongoing IT are planned and priced with you before any work starts. We're a nonprofit too, and we work to fit what a community organization can afford.",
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
