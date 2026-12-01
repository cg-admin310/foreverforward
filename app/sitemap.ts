import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

type ChangeFrequency = "weekly" | "monthly" | "always" | "hourly" | "daily" | "yearly" | "never";

// Public pages that resolve today. Thank-you pages (/events/success,
// /get-involved/donate/success), the impact page while it has no numbers, and
// anything behind a sign-in stay out.
const staticRoutes = [
  "",
  "/about",
  "/about/travis",
  "/our-work",
  "/accountability",
  "/how-we-built-this",
  "/for-funders",
  "/programs",
  "/events",
  "/events/movies-on-the-menu",
  "/events/off-the-clock",
  "/events/family-takeovers",
  "/events/crown-work",
  "/network",
  "/network/join-the-network",
  "/contact",
  "/privacy",
  "/terms",
  "/get-involved/donate",
  "/get-involved/volunteer",
  "/get-involved/partner",
  "/get-involved/enroll",
];

// Program slugs: umbrellas, their sub-programs, and the Marigold/CommonGround
// tool pages. Each one resolves under app/(marketing)/programs.
const programSlugs = [
  "career-forward",
  "future-tech",
  "tech-ready-youth",
  "tech-for-organizations",
  "father-forward",
  "future-tech-sessions",
  "it-foundations",
  "networking-live",
  "future-tech-lab",
  "stories-from-my-future",
  "marigold",
  "commonground",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  // Static pages
  const staticPages: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: (route === "" ? "weekly" : "monthly") as ChangeFrequency,
    priority: route === "" ? 1.0 : route === "/about" || route === "/programs" ? 0.9 : 0.7,
  }));

  // Program pages
  const programPages: MetadataRoute.Sitemap = programSlugs.map((slug) => ({
    url: `${SITE_URL}/programs/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as ChangeFrequency,
    priority: 0.8,
  }));

  return [...staticPages, ...programPages];
}
