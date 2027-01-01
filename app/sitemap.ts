import { EXPERIENCES, experienceHref } from "@/lib/data/experiences";
import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getPublishedEvents } from "@/lib/actions/events";
import { createAdminClient } from "@/lib/supabase/admin";
import { TEEN_CLASSES } from "@/lib/data/learning-network";
import { ACADEMY } from "@/lib/lula/academy";
import { GAMES } from "@/lib/lula/catalog";
import { COLORING, SHEETS } from "@/lib/lula/little/activities";
import { CLASSES } from "@/lib/lula/little/classes";
import { LIBRARY, STORY_GAME } from "@/lib/lula/little/library";
import { BUILDS } from "@/lib/lula/little/deck/builds";
import { BOOKS } from "@/lib/lula/little/deck/books";
import { CASES } from "@/lib/lula/little/deck/cases";
import { DECK, DECK_GAMES } from "@/lib/lula/little/deck/deck";
import { RACES } from "@/lib/lula/world";
import { LITTLE } from "@/lib/lula/little/games";
import { EXHIBITS, makerHref } from "@/lib/lula/museum";
import { wonderHref, WONDERS } from "@/lib/lula/wonder";

// Rebuilt hourly, so new events show up and a database hiccup at build time
// doesn't leave them out for long.
export const revalidate = 3600;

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
  "/experiences",
  ...EXPERIENCES.map(experienceHref),
  "/reentry",
  "/work-with-us",
  "/events",
  "/events/movies-on-the-menu",
  "/events/off-the-clock",
  "/events/family-takeovers",
  "/events/crown-work",
  "/network",
  "/network/courses",
  "/network/join-the-network",
  "/proving-ground",
  "/lula",
  "/lula/center",
  "/lula/arcade",
  "/lula/explore",
  "/lula/projects",
  "/lula/tracks",
  "/lula/family/tracks",
  "/lula/rewards",
  "/lula/reports",
  "/lula/educators",
  "/lula/educators/feed",
  "/lula/courses",
  ...TEEN_CLASSES.map((c) => `/lula/courses/${c.slug}`),
  "/lula/grown-ups",
  "/lula/family",
  "/lula/makers",
  ...EXHIBITS.map(makerHref),
  "/lula/wonder",
  ...WONDERS.map(wonderHref),
  "/lula/little",
  DECK,
  `${DECK}/games`,
  ...DECK_GAMES.map((g) => `${DECK}/games/${g.id}`),
  `${DECK}/make/comic`,
  ...BUILDS.map((b) => `${DECK}/make/${b.id}`),
  `${DECK}/mystery`,
  ...CASES.map((c) => `${DECK}/mystery/${c.id}`),
  `${DECK}/library`,
  ...BOOKS.map((b) => `${DECK}/library/${b.id}`),
  `${DECK}/know`,
  `${DECK}/city`,
  ...RACES.map((r) => `${DECK}/city/${r.id}`),
  "/lula/little/robot-factory",
  "/lula/little/mango-rescue",
  "/lula/little/first-store",
  "/lula/little/detective-club",
  "/lula/little/weather-machine",
  "/lula/little/fly-with-bessie",
  "/lula/little/hop-squad",
  "/lula/little/zoom-crew",
  "/lula/little/full-sync",
  "/lula/little/planet",
  "/lula/little/library",
  ...LIBRARY.filter((b) => b.shelf !== "g35").map((b) => `/lula/little/library/${b.id}`),
  "/lula/little/activities",
  ...COLORING.map((c) => `/lula/little/activities/color/${c.id}`),
  ...SHEETS.map((s) => `/lula/little/activities/workbook/${s.id}`),
  "/lula/little/rewards",
  "/lula/little/teachers",
  ...CLASSES.map((c) => `/lula/little/activities/${c.id}`),
  "/lula/base",
  ...LITTLE.filter((g) => g.id !== STORY_GAME).map((g) => `/lula/little/${g.id}`),
  ...ACADEMY.map((c) => `/lula/learn/${c.id}`),
  ...GAMES.map((g) => `/lula/play/${g.id}`),
  "/contact",
  "/privacy",
  "/terms",
  "/accessibility",
  "/get-involved/donate",
  "/get-involved/sponsor",
  "/get-involved/give-products",
  "/get-involved/volunteer",
  "/get-involved/partner",
  "/get-started",
  "/families",
  "/adults",
];

// Program slugs: umbrellas, their sub-programs, and the Marigold/CommonGround
// tool pages. Each one resolves under app/(marketing)/programs.
const programSlugs = [
  "future-tech",
  "tech-for-organizations",
  "future-tech-sessions",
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

  // Event pages and the public course syllabi, read live. If the database is
  // slow or down, the sitemap still lists everything else.
  let eventPages: MetadataRoute.Sitemap = [];
  try {
    const res = await getPublishedEvents();
    if (res.success && res.data) {
      const all = [res.data.featured, ...res.data.upcoming, ...res.data.past].filter(
        (e): e is NonNullable<typeof e> => Boolean(e),
      );
      const seen = new Set<string>();
      eventPages = all
        .filter((e) => !seen.has(e.slug) && seen.add(e.slug))
        .map((e) => ({
          url: `${SITE_URL}/events/${e.slug}`,
          lastModified: e.updated_at ?? now,
          changeFrequency: "weekly" as ChangeFrequency,
          priority: new Date(e.start_datetime) >= new Date(now) ? 0.8 : 0.4,
        }));
    }
  } catch {
    // leave event pages out this time
  }

  let coursePages: MetadataRoute.Sitemap = [];
  try {
    const { data } = await createAdminClient()
      .from("net_courses")
      .select("slug, updated_at")
      .eq("tier", "signature")
      .eq("status", "published")
      .eq("public_syllabus", true);
    coursePages = [...new Map((data ?? []).map((c) => [c.slug, c])).values()].map((c) => ({
      url: `${SITE_URL}/network/courses/${c.slug}`,
      lastModified: c.updated_at ?? now,
      changeFrequency: "monthly" as ChangeFrequency,
      priority: 0.8,
    }));
  } catch {
    // leave course pages out this time
  }

  return [...staticPages, ...programPages, ...eventPages, ...coursePages];
}
