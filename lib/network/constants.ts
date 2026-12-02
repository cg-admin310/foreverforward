// Shared, client-safe constants and helpers for the Learning Network.

export const NETWORK_BASE = "/network";

/** Path inside an org's site, e.g. orgPath("acme", "courses") -> /network/acme/courses */
export function orgPath(slug: string, sub = ""): string {
  const clean = sub.replace(/^\/+/, "");
  return clean ? `${NETWORK_BASE}/${slug}/${clean}` : `${NETWORK_BASE}/${slug}`;
}

/** Slugs that can't be org slugs because they'd collide with network routes. */
export const RESERVED_ORG_SLUGS = new Set([
  "api", "admin", "network", "new", "sign-in", "join", "login", "signup", "portal", "www", "verify", "guardian",
  "courses", "join-the-network",
]);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/* --------------------------------------------------------------------------
 * The lesson engine's two dials.
 *   style = the shape a lesson takes (how you take information in)
 *   lens  = the world its examples come from (what you already know)
 * A lesson rewritten for (style, lens) teaches exactly the same key points.
 * ------------------------------------------------------------------------ */

export interface LearningStyle {
  id: string;
  label: string;
  blurb: string;
}

export const LEARNING_STYLES: LearningStyle[] = [
  { id: "standard", label: "Plain and simple", blurb: "Clear, friendly reading. No fluff." },
  { id: "visual", label: "Show me", blurb: "Diagrams, flows, and side-by-side tables." },
  { id: "story", label: "Tell me a story", blurb: "Follow one person through a real situation." },
  { id: "steps", label: "Step by step", blurb: "Short numbered steps and things to try." },
];

export interface LearningLens {
  id: string;
  label: string;
}

export const LEARNING_LENSES: LearningLens[] = [
  { id: "general", label: "Everyday life" },
  { id: "sports", label: "Sports" },
  { id: "medical", label: "Nursing & medical" },
  { id: "finance", label: "Money & finance" },
  { id: "trucking", label: "Trucking & driving" },
  { id: "barber-beauty", label: "Barber & beauty" },
  { id: "cooking", label: "Cooking & kitchens" },
  { id: "teaching", label: "Teaching & school" },
  { id: "first-responder", label: "Fire & first response" },
  { id: "trades", label: "Construction & trades" },
  { id: "music-pop", label: "Music & pop culture" },
  { id: "gaming", label: "Gaming" },
];

export const DEFAULT_STYLE = "standard";
export const DEFAULT_LENS = "general";

export function styleLabel(id: string): string {
  return LEARNING_STYLES.find((s) => s.id === id)?.label ?? id;
}

export function lensLabel(id: string, custom?: string | null): string {
  return LEARNING_LENSES.find((l) => l.id === id)?.label ?? custom ?? id;
}

export function isStandard(style: string, lens: string): boolean {
  return style === DEFAULT_STYLE && lens === DEFAULT_LENS;
}

/** A member-typed lens ("I fix HVAC systems") becomes a stable cache key. */
export function customLensId(text: string): string {
  return `my-${slugify(text).slice(0, 40)}`;
}

export const LESSON_TOPICS: { id: string; label: string }[] = [
  { id: "computers", label: "Computers & hardware" },
  { id: "software", label: "Software" },
  { id: "networking", label: "Networking & internet" },
  { id: "cloud", label: "Cloud" },
  { id: "ai", label: "AI" },
  { id: "security", label: "Staying safe online" },
  { id: "emerging", label: "Emerging tech" },
  { id: "data", label: "Data & databases" },
  { id: "money", label: "Money & finance" },
  { id: "school", label: "School & college" },
  { id: "wellness", label: "Wellness" },
  { id: "life", label: "Life skills" },
  { id: "general", label: "General" },
];

export function topicLabel(id: string): string {
  return LESSON_TOPICS.find((t) => t.id === id)?.label ?? id;
}

export function formatPrice(cents: number): string {
  if (!cents) return "Free";
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

/* --------------------------------------------------------------------------
 * Org theming. Orgs pick two colors; we derive readable text colors so an
 * org can't brand itself into unreadable buttons.
 * ------------------------------------------------------------------------ */

export function normalizeHex(input: string | null | undefined, fallback: string): string {
  const v = (input ?? "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    return ("#" + v.slice(1).split("").map((c) => c + c).join("")).toUpperCase();
  }
  return fallback;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** Black or white, whichever reads better on the given background. */
export function readableOn(hex: string): string {
  return luminance(hex) > 0.4 ? "#0F1E45" : "#FFFFFF";
}

/**
 * Forever Forward, the host organization, always wears the site's brand
 * (Lamplight midnight and marigold, and its mark), whatever its stored
 * settings say. Partner organizations keep their own colors and logo.
 */
export const HOST_BRAND = {
  primary_color: "#0F1E45",
  accent_color: "#F2A93B",
  logo_url: "/images/brand/ff-icon-mark.svg",
} as const;

export function withHostBrand<T extends { is_host?: boolean | null; primary_color: string; accent_color: string; logo_url?: string | null }>(
  org: T,
): T {
  if (!org.is_host) return org;
  return { ...org, primary_color: HOST_BRAND.primary_color, accent_color: HOST_BRAND.accent_color, logo_url: HOST_BRAND.logo_url };
}

export function orgThemeVars(org: {
  primary_color: string;
  accent_color: string;
}): Record<string, string> {
  const primary = normalizeHex(org.primary_color, "#0F1E45");
  const accent = normalizeHex(org.accent_color, "#F2A93B");
  return {
    "--org-primary": primary,
    "--org-on-primary": readableOn(primary),
    "--org-accent": accent,
    "--org-on-accent": readableOn(accent),
    // An accent that is safe as text/links on a white card.
    "--org-ink": luminance(accent) > 0.4 ? (luminance(primary) > 0.4 ? "#0F1E45" : primary) : accent,
  };
}

/** Sponsor slots per course: Forever Forward chapters, or partner sponsor pages. */
export const MAX_SPONSOR_SLOTS = 4;

/** "Jordan Mitchell" → "Jordan M.": some members are minors, so public pages never show a full name. */
export function shortName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Member";
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
