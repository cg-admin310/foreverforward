import { COOL } from "./little/full-sync";
import "server-only";
// What a kid did, in plain words, for their parent or guardian to read.

import { createAdminClient } from "@/lib/supabase/admin";
import { ACADEMY } from "./academy";
import { BUCKETS, totalPoints } from "./buckets";
import { levelOf, levelPoints, STAR_PAGE } from "./level";
import { game, PROJECTS } from "./catalog";
import { TOGETHER, togetherKey } from "./little/activities";
import { BUILDS } from "./little/deck/builds";
import { bookKey, BOOKS } from "./little/deck/books";
import { CASES } from "./little/deck/cases";
import { buildKey, COMIC_KEY, deckGame } from "./little/deck/deck";
import { KNOW, knowKey } from "./little/deck/know";
import { BESSIE, flightKey } from "./little/bessie";
import { caseKey, CLUB, PLANS as MYSTERIES } from "./little/club";
import { FACTORY, NAMES, openBot, order, ORDERS, jobKey } from "./little/factory";
import { CLASSES, lessonKey } from "./little/classes";
import { littleGame } from "./little/games";
import { STORY_GAME } from "./little/library";
import { bookWork, pagesRead } from "./learning";
import { CALLS, callKey, RESCUE } from "./little/rescue";
import { dayKey, openShop, PLANS, shopName, STORE } from "./little/store";
import { GRADES, HOP, levelKey as hopKey, LEVELS as HOP_LEVELS } from "./little/hop";
import { raceKey, RACES, ZOOM } from "./little/zoom";
import { jobKey as weatherKey, PLANS as SKY_JOBS, WEATHER } from "./little/weather";
import { EXHIBITS, makerKey } from "./museum";
import { JOBS } from "./outpost/jobs";
import type { LulaSave } from "./save";
import { TRACK_IDS, trackName } from "./tracks/track";
import { wonderOfKey } from "./wonder";

export type ActivityKind = "play" | "learn" | "make" | "friends" | "educator";
export interface Activity {
  kind: ActivityKind;
  line: string;
}

/** Writes it down. Does nothing for a player with no parent account (the table only takes linked kids). */
export async function logActivity(kidId: string, rows: Activity[]): Promise<void> {
  if (!rows.length) return;
  await createAdminClient().from("lula_activity").insert(rows.slice(0, 20).map((r) => ({ kid_id: kidId, kind: r.kind, line: r.line.slice(0, 200) })));
}

const times = (n: number) => (n > 1 ? ` ${n} times` : "");

const PAGES = ["Online answers", "Paper review", "Answer key opened", "Coloring"];
/** Books and worksheets, from the finishes themselves, so a parent sees which one and how it went. */
function finished(old: LulaSave, now: LulaSave): Activity[] {
  const had = new Set(old.history.map((h) => h.id));
  return now.history.filter((h) => !had.has(h.id)).flatMap((h): Activity[] => {
    const notes = [h.of && `${h.right} of ${h.of} right`, h.mode === "Paper review" && "checked by a grown-up", h.mode === "Answer key opened" && "with the answers open"].filter(Boolean).join(", ");
    const went = notes && ` (${notes})`;
    if (h.mode?.startsWith("Track")) return [{ kind: "learn", line: `${h.mode === "Track check" ? `Took the ${h.level === "Last check" ? "last" : "first"} check on the ${h.title}` : h.mode === "Track practice" ? `Did extra practice on the ${h.title}: ${h.skill}` : `Finished ${h.level?.toLowerCase()} on the ${h.title}: ${h.skill}`}${h.of ? ` (${h.right} of ${h.of} right${h.mode === "Track day" || h.mode === "Track practice" ? " on the first try" : ""})` : ""}` }];
    const book = bookWork(h);
    if (book && book !== "chapter") return [{ kind: "learn", line: `${book === "alone" ? "Read" : "Listened to"} a book: ${h.title}${h.of ? ` (${h.right} of ${h.of} right on the first try)` : ""}${h.heardOf ? `. Read out loud: ${pagesRead(h) && `${pagesRead(h)}, `}${h.heard} of ${h.heardOf} words heard` : ""}` }];
    if (h.page === STAR_PAGE && h.points) return [{ kind: "play", line: "Got all three stars for the day" }];
    if (h.page && h.mode === "Coloring") return [{ kind: "make", line: `Colored a page: ${h.title}` }];
    if (h.page && PAGES.includes(h.mode ?? "")) return [{ kind: "learn", line: `Finished a worksheet: ${h.title}${went}` }];
    return [];
  });
}

/** What's new between two saves. */
export function whatsNew(old: LulaSave | null, now: LulaSave): Activity[] {
  if (!old) return totalPoints(now.points) ? [{ kind: "play", line: `Signed in for the first time and brought ${totalPoints(now.points)} points along` }] : [{ kind: "play", line: "Signed in for the first time" }];
  const out = finished(old, now);
  const named = out.some((a) => a.line.includes(" a book: "));
  for (const id of TRACK_IDS) {
    const t = now.tracks[id];
    if (t?.by === "kid" && t.at !== old.tracks[id]?.at && !t.off) out.push({ kind: "learn", line: `Started a ${t.len}-day ${trackName(id)} track` });
  }
  for (const [id, n] of Object.entries(now.plays)) {
    // Named above, book by book.
    if (id === STORY_GAME && named) continue;
    const more = n - (old.plays[id] ?? 0);
    const g = game(id) ?? littleGame(id) ?? deckGame(id) ?? (id === COOL.id ? COOL : id === FACTORY.id ? FACTORY : id === RESCUE.id ? RESCUE : id === STORE.id ? STORE : id === CLUB.id ? CLUB : id === BESSIE.id ? BESSIE : id === WEATHER.id ? WEATHER : id === HOP.id ? HOP : id === ZOOM.id ? ZOOM : undefined);
    const w = wonderOfKey(id);
    if (more > 0 && w) out.push({ kind: "learn", line: `Found out: ${w.q} (${w.skill.toLowerCase()})` });
    if (more > 0 && g) out.push({ kind: "play", line: `Played ${g.name}${times(more)} (${"skill" in g ? g.skill.toLowerCase() : ""})`.replace(" ()", "") });
  }
  for (const [id, n] of Object.entries(now.jobs)) {
    const more = n - (old.jobs[id] ?? 0);
    const j = JOBS.find((x) => x.id === id);
    if (more > 0 && j) out.push({ kind: "learn", line: `Finished a fix-it job: ${j.name}${times(more)}` });
  }
  for (const c of ACADEMY) {
    const [a, b] = now.checks[c.id] ?? [-1, -1];
    const [x, y] = old.checks[c.id] ?? [-1, -1];
    if (a >= 0 && x < 0) out.push({ kind: "learn", line: `Started ${c.name}. First check: ${a} out of 100` });
    if (b > y) out.push({ kind: "learn", line: `Finished ${c.name}. Last check: ${b} out of 100${a >= 0 ? `, from ${a}` : ""}` });
  }
  for (const p of PROJECTS) if (now.done.includes(`p:${p.id}`) && !old.done.includes(`p:${p.id}`)) out.push({ kind: "make", line: `Finished a project: ${p.name}` });
  const fresh = (key: string) => now.done.includes(key) && !old.done.includes(key);
  for (const c of CLASSES) c.lessons.forEach((l, i) => fresh(lessonKey(c.id, i)) && out.push({ kind: "learn", line: `Finished a lesson: ${l.t} (${c.name.toLowerCase()})` }));
  for (const t of TOGETHER) if (fresh(togetherKey(t.id))) out.push({ kind: "make", line: `Did a project with a grown-up: ${t.name}` });
  for (const b of BUILDS) if (fresh(buildKey(b.id))) out.push({ kind: "make", line: `Built and tested something: ${b.name}` });
  if (fresh(COMIC_KEY)) out.push({ kind: "make", line: "Finished a comic" });
  for (const e of EXHIBITS) if (fresh(makerKey(e.id))) out.push({ kind: "learn", line: `Got an invention working: ${e.name}, ${e.title.toLowerCase()} (${e.skill.toLowerCase()})` });
  for (const c of CASES) if (fresh(c.key)) out.push({ kind: "learn", line: `Read and solved a mystery: ${c.title}` });
  for (const b of BOOKS) if (fresh(bookKey(b.id))) out.push({ kind: "learn", line: `Finished a book: ${b.title}` });
  for (const k of KNOW) if (fresh(knowKey(k.id))) out.push({ kind: "learn", line: `Got ready for middle school: ${k.name.toLowerCase()}` });
  for (const o of ORDERS) if (fresh(jobKey(o))) out.push({ kind: "learn", line: `Built a robot that finished a job: ${order(o.id)!.title}` });
  for (const c of CALLS) if (fresh(callKey(c))) out.push({ kind: "learn", line: `Planned a rescue, step by step: ${c.title}` });
  for (const p of PLANS) if (fresh(dayKey(p))) out.push({ kind: "learn", line: `Ran a store for the day: ${p.title}` });
  for (const p of MYSTERIES) if (fresh(caseKey(p))) out.push({ kind: "learn", line: `Solved a mystery: ${p.title}` });
  for (const p of SKY_JOBS) if (fresh(weatherKey(p))) out.push({ kind: "learn", line: `Tested the weather until it worked: ${p.title}` });
  for (const g of GRADES) {
    const won = HOP_LEVELS.filter((l) => fresh(hopKey(g.id, l.id)));
    if (won.length) out.push({ kind: "learn", line: `Won ${won.length === 1 ? "a star cell" : `${won.length} star cells`} in ${HOP.name} with math and reading (${g.name}): ${won.map((l) => l.name).join(", ")}` });
    const raced = RACES.filter((r) => fresh(raceKey(g.id, r.id)));
    if (raced.length) out.push({ kind: "learn", line: `Finished ${raced.length === 1 ? "a race" : `${raced.length} races`} in ${ZOOM.name} with math and reading (${g.name}): ${raced.map((r) => r.name).join(", ")}` });
  }
  if (fresh(flightKey("k2")) || fresh(flightKey("35"))) out.push({ kind: "learn", line: "Learned four French flying words and the story of Bessie Coleman" });
  const shop = openShop(now.store);
  if (shop && !old.store) out.push({ kind: "make", line: `Opened a store called ${shopName(shop)}` });
  const had = new Set(old.bots.map((b) => openBot(b)?.name));
  for (const b of now.bots.map(openBot)) if (b && !had.has(b.name)) out.push({ kind: "make", line: `Built a robot and named it ${NAMES[b.name]}` });
  const [was, is] = [levelOf(levelPoints(old)).level, levelOf(levelPoints(now)).level];
  if (is > was) out.push({ kind: "play", line: `Reached level ${is}` });
  return out;
}

/** Their strongest and quietest buckets, for the weekly email. */
export const topBucket = (s: LulaSave) => [...BUCKETS].sort((a, b) => s.points[b.id] - s.points[a.id])[0];
