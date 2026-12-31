// What the program finder can suggest: every real program, course, tool and
// event series on the site, built from the same data the pages use, plus a
// few words for each so the keyword fallback can match without AI.

import { EXPERIENCES, experienceHref } from "@/lib/data/experiences";
import { UMBRELLAS, FATHER_FORWARD_PROJECT, TECH_READY_YOUTH_ONLINE } from "@/lib/data/umbrellas";

export interface FinderEntry {
  id: string;
  name: string;
  href: string;
  who: string;
  line: string;
  /** Words that point here, for the fallback matcher. */
  words: string[];
}

const WORDS: Record<string, string[]> = {
  "it-foundations": ["job", "career", "i.t.", "it job", "it career", "cyber", "cybersecurity", "comptia", "certification", "help desk", "better-paying", "paying job", "training"],
  "father-forward": ["dad", "father", "fathers", "brotherhood", "men"],
  "future-tech-sessions": ["ai", "robot", "drone", "3d", "printer", "satellite", "elder", "grandma", "senior", "curious", "learn", "neighborhood"],
  "future-tech-lab": ["teen", "16", "17", "18", "robot", "3d", "printing", "satellite", "gaming", "hands-on", "after school"],
  "stories-from-my-future": ["story", "stories", "storytelling", "heroes", "draw", "imagine", "creative"],
  "father-forward-project": ["course", "class", "free course", "dad", "father", "it", "computer", "career"],
  "tech-ready-youth-online": ["course", "class", "teen", "13", "14", "15", "middle school", "high school", "free course", "video games", "games"],
  marigold: ["iep", "special education", "school plan", "504", "disability", "speech", "therapy", "my child"],
  commonground: ["co-parent", "coparent", "custody", "ex", "parenting plan", "schedule with my ex"],
  "tech-for-organizations": ["nonprofit", "church", "business", "organization", "website", "ai for my", "staff", "systems", "small business", "school"],
  bring_proving_ground: ["data center", "vr", "headset", "virtual reality", "simulation", "workforce", "our clients", "reentry program", "our site"],
  bring_story_time: ["story time", "storytime", "2nd grade", "3rd grade", "4th grade", "second graders", "third graders", "fourth graders", "elementary school", "sprig"],
  bring_escape_tower: ["escape room", "4th grade", "5th grade", "6th grade", "students", "classroom", "teacher", "my class"],
  reentry: ["reentry", "prison", "jail", "parole", "probation", "coming home", "incarcerated", "felony", "my record", "a record"],
  "work-with-us": ["tutor", "teach for you", "hiring", "work for you", "case worker", "caseworker", "trainer", "work with you"],
  events: ["movie", "family", "fun", "outing", "event", "dinner", "weekend", "takeover", "grown folks"],
};

function build(): FinderEntry[] {
  const out = new Map<string, FinderEntry>();
  for (const u of Object.values(UMBRELLAS)) {
    for (const p of u.programs) {
      if (out.has(p.slug)) continue;
      out.set(p.slug, {
        id: p.slug,
        name: p.name,
        href: `/programs/${p.slug}`,
        who: p.who,
        line: p.tagline,
        words: WORDS[p.slug] ?? [],
      });
    }
  }
  const extra: FinderEntry[] = [
    {
      id: "father-forward-project",
      name: FATHER_FORWARD_PROJECT.name,
      href: FATHER_FORWARD_PROJECT.href,
      who: FATHER_FORWARD_PROJECT.who,
      line: FATHER_FORWARD_PROJECT.tagline,
      words: WORDS["father-forward-project"],
    },
    {
      id: "tech-ready-youth-online",
      name: TECH_READY_YOUTH_ONLINE.name,
      href: TECH_READY_YOUTH_ONLINE.href,
      who: TECH_READY_YOUTH_ONLINE.who,
      line: TECH_READY_YOUTH_ONLINE.tagline,
      words: WORDS["tech-ready-youth-online"],
    },
    {
      id: "marigold",
      name: "Marigold",
      href: "/programs/marigold",
      who: "Parents of a child with an IEP",
      line: "Explains your child's IEP in plain language. Free.",
      words: WORDS.marigold,
    },
    {
      id: "commonground",
      name: "CommonGround",
      href: "/programs/commonground",
      who: "Co-parents",
      line: "A co-parenting app we partner with, to take the heat out of raising kids across two homes.",
      words: WORDS.commonground,
    },
    {
      id: "tech-for-organizations",
      name: "Tech for Organizations",
      href: "/programs/tech-for-organizations",
      who: "Nonprofits, churches, schools and small businesses",
      line: "Bring us the one task that eats your week; we build the fix with your team.",
      words: WORDS["tech-for-organizations"],
    },
    {
      id: "events",
      name: "Making Moments events",
      href: "/events",
      who: "Families, grown folks and the whole neighborhood",
      line: "Free movie nights with dinner, grown-folks outings and family days.",
      words: WORDS.events,
    },
  ];
  for (const e of EXPERIENCES) extra.push({ id: e.id, name: e.name, href: experienceHref(e), who: `Schools and organizations. ${e.who}`, line: e.line, words: WORDS[e.id] });
  extra.push(
    { id: "reentry", name: "Coming home", href: "/reentry", who: "People home from jail or prison, and reentry programs", line: "Free classes, job simulators and a case manager. We don't ask about your record.", words: WORDS.reentry },
    { id: "work-with-us", name: "Work with us", href: "/work-with-us", who: "Tutors, trainers and case workers", line: "Tutor kids, teach our classes or help adults plan.", words: WORDS["work-with-us"] },
  );
  for (const e of extra) out.set(e.id, e);
  return [...out.values()];
}

export const FINDER_CATALOG: FinderEntry[] = build();

// Text the fallback won't match at all: harmful asks and obvious off-topic
// requests. (The AI path judges these itself.)
const NOPE = ["hack", "crack", "steal", "password of", "someone else's", "neighbor's", "poem", "stock", "crypto", "weather", "bet ", "gambl"];

/** Up to three entries whose words appear in the text, best first. No AI. */
export function keywordMatch(text: string): FinderEntry[] {
  const lower = text.toLowerCase();
  if (NOPE.some((w) => lower.includes(w))) return [];
  const t = ` ${lower.replace(/[^a-z0-9+'. -]/g, " ")} `;
  const scored = FINDER_CATALOG.map((e) => ({
    e,
    score: e.words.reduce((n, w) => n + (t.includes(` ${w} `) || (w.length > 4 && t.includes(w)) ? 1 : 0), 0),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((x) => x.e);
}
