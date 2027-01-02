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
  { id: "visual", label: "Show me", blurb: "Pictures first: diagrams, icons and side-by-side comparisons." },
  { id: "story", label: "Tell me a story", blurb: "Follow one person through a real situation." },
  { id: "steps", label: "Step by step", blurb: "One step at a time, with boxes to tick off." },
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

/**
 * Lesson versions written for teenagers are kept under their own lens, the
 * lens id with this on the end ("general~teen"), so a teen version and the one
 * adults read are never served to each other. A lens id a member can pick or
 * type never contains "~".
 */
export const TEEN_LENS_SUFFIX = "~teen";

export function teenLens(lens: string): string {
  return `${lens}${TEEN_LENS_SUFFIX}`;
}

/** Where the hand-written teen version of a lesson is kept: the plain style, the everyday lens. */
export const TEEN_STANDARD_LENS = teenLens(DEFAULT_LENS);
export const TEEN_STANDARD_LABEL = "Everyday life (teens)";

/**
 * Signature courses written for teenagers. Present mode shows the teen version
 * of each lesson for these, because the room is teens even though the person
 * presenting is an adult.
 */
export const TEEN_COURSE_SLUGS: readonly string[] = ["tech-ready-youth"];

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

const DARK_TEXT = "#0F1E45";
const LIGHT_TEXT = "#FFFFFF";
/** The page background org colors sit on (paper); darker than white, so the stricter test. */
const PAGE = "#F5F7FC";

/** WCAG contrast ratio between two colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Midnight or white, whichever has more contrast on the given background. */
export function readableOn(hex: string): string {
  return contrast(hex, LIGHT_TEXT) >= contrast(hex, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT;
}

/** Mixes a color toward black (amount < 0) or white (amount > 0), 0 to 1. */
function mix(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const target = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  const ch = (c: number) => Math.round(c + (target - c) * t);
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase()}`;
}

/**
 * The color itself, shifted just enough that midnight or white text on it
 * reaches 4.5:1 (WCAG AA). Most brand colors pass untouched; a mid-tone like
 * #FF8800 gets a little darker or lighter, so an org can't pick a color that
 * makes its buttons unreadable.
 */
export function readableBackground(hex: string): string {
  if (Math.max(contrast(hex, LIGHT_TEXT), contrast(hex, DARK_TEXT)) >= 4.5) return hex;
  const towardDark = contrast(hex, LIGHT_TEXT) >= contrast(hex, DARK_TEXT);
  for (let step = 1; step <= 20; step++) {
    const c = mix(hex, (towardDark ? -1 : 1) * step * 0.05);
    if (contrast(c, towardDark ? LIGHT_TEXT : DARK_TEXT) >= 4.5) return c;
  }
  return towardDark ? DARK_TEXT : LIGHT_TEXT;
}

/** A color for links and focus outlines on white and paper: the accent, the primary, or the accent darkened until it reads. */
function readableInk(accent: string, primary: string): string {
  for (const c of [accent, primary]) if (contrast(c, PAGE) >= 4.5) return c;
  for (let step = 1; step <= 20; step++) {
    const c = mix(accent, -step * 0.05);
    if (contrast(c, PAGE) >= 4.5) return c;
  }
  return DARK_TEXT;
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
  // Both colors are nudged, if needed, so text on them always reaches 4.5:1.
  const primary = readableBackground(normalizeHex(org.primary_color, "#0F1E45"));
  const accent = readableBackground(normalizeHex(org.accent_color, "#F2A93B"));
  return {
    "--org-primary": primary,
    "--org-on-primary": readableOn(primary),
    "--org-accent": accent,
    "--org-on-accent": readableOn(accent),
    // Safe as text, links and focus outlines on white and paper.
    "--org-ink": readableInk(accent, primary),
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

/**
 * May this person type replies in a group? On LULA, the kids' side,
 * only educators and staff write anything: kids can't type to each other or
 * to an educator.
 */
export const canReplyIn = (orgSlug: string, canTeach: boolean) => canTeach || !(orgSlug === "lula" || orgSlug.startsWith("lula-"));

/** The private place for files attached to posts (database file 057), and the address the site hands them out at. */
export const POST_FILES = "network-posts";
export const POST_FILE_PATH = "/api/network/file/";
