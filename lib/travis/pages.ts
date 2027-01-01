import "server-only";
// Lets Travis and Sprig read our own public pages, so what they say keeps up
// when a page changes. Only pages on the list below, always as a visitor who
// isn't signed in.

import { z } from "zod";
import { PAGES } from "@/lib/seo/pages";
import { SITE_URL } from "@/lib/site";
import { tool, type TravisTool } from "@/lib/travis/run";

const MORE: Record<string, string> = {
  "/privacy": "Our privacy policy.",
  "/terms": "Our terms of use.",
  "/programs/future-tech-sessions": "Ninety-minute hands-on AI, robot and 3D printing sessions.",
  "/programs/future-tech-lab": "Future Tech Lab for teens 16 and up.",
  "/programs/stories-from-my-future": "Kids 6 to 12 write and make their own hero story.",
  "/network/courses/father-forward-project": "The Father Forward Project, chapter by chapter, and classes to join.",
  "/network/join-the-network/safety": "Safety rules for partner organizations that teach our courses.",
};
/** These only forward somewhere else. */
const MOVED = ["/get-involved/enroll"];
const inLula = (p: string) => p === "/lula" || p.startsWith("/lula/");

/** "- /path: what's there", for the instructions. */
export function pageList(lula: boolean): string {
  const all = { ...Object.fromEntries(Object.entries(PAGES).map(([p, s]) => [p, s.description])), ...MORE };
  return Object.entries(all)
    .filter(([p]) => inLula(p) === lula && !MOVED.includes(p))
    .map(([p, d]) => `- ${p}: ${d}`)
    .join("\n");
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", "#39": "'", nbsp: " " };
/** The words on a page, without menus, code or the footer. */
export function pageWords(html: string): string {
  return html
    .slice(Math.max(0, html.indexOf("<body")))
    .replace(/<(script|style|svg|noscript|header|footer|nav)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(amp|lt|gt|quot|#x27|#39|nbsp);/g, (_, e: string) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();
}

export const readPage: TravisTool = tool({
  name: "read_page",
  description: "Reads one of our public pages as it is today. Use it when the answer isn't already in your instructions: details, rules, what's included, how something works. One page is usually enough.",
  status: "Reading that page",
  input: z.object({ path: z.string().max(120).describe("Exactly as written in your page list, like /get-involved/volunteer") }),
  run: async ({ path }) => {
    if (!(path in PAGES) && !(path in MORE)) return { error: "That page isn't on the list. Pick one that is." };
    const res = await fetch(`${SITE_URL}${path}`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`${path} answered ${res.status}`);
    // Some pages are mostly a game, so the line about them goes along.
    return { path, about: (PAGES as Record<string, { description: string }>)[path]?.description ?? MORE[path], words: pageWords(await res.text()).slice(0, 12_000) };
  },
});
