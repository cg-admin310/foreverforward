import type { Metadata } from "next";
import { JsonLd, generateBreadcrumbSchema, generateFAQSchema } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/seo/metadata";
import { COMMUNITY_TECH, ORG_SERVICES } from "@/lib/constants";
import { TechForOrganizationsContent, type OrgFaq } from "./tech-for-organizations-content";
import { pageMetadata } from "@/lib/seo/pages";

const PATH = "/programs/tech-for-organizations";
const HERO_IMAGE = "/images/community/tech-for-orgs.jpg";

export const metadata: Metadata = pageMetadata("/programs/tech-for-organizations");

// Plain data so it can feed both the FAQ section and the FAQPage schema.
const FAQS: OrgFaq[] = [
  {
    q: "What does it cost?",
    a: "Our Learning Network courses are free for your learners. Running a course yourself is the lower-cost option; having one of our instructors lead it at your site is more interactive and includes the data center visit. We'll send you a quote for either, and a sponsor can cover it. Future Tech Sessions are free for the people who come. For websites, member systems and custom tools, we scope the work with you on the first call.",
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
