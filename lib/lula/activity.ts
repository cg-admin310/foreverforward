import { COOL } from "./little/full-sync";
import "server-only";
// What a kid did, in plain words, for their parent or guardian to read.

import { createAdminClient } from "@/lib/supabase/admin";
import { ACADEMY } from "./academy";
import { BUCKETS, levelOf, totalPoints } from "./buckets";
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
import { littleGame } from "./little/games";
import { CALLS, callKey, RESCUE } from "./little/rescue";
import { dayKey, openShop, PLANS, shopName, STORE } from "./little/store";
import { jobKey as weatherKey, PLANS as SKY_JOBS, WEATHER } from "./little/weather";
import { EXHIBITS, makerKey } from "./museum";
import { JOBS } from "./outpost/jobs";
import type { LulaSave } from "./save";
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

/** What's new between two saves. */
export function whatsNew(old: LulaSave | null, now: LulaSave): Activity[] {
  if (!old) return totalPoints(now.points) ? [{ kind: "play", line: `Signed in for the first time and brought ${totalPoints(now.points)} points along` }] : [{ kind: "play", line: "Signed in for the first time" }];
  const out: Activity[] = [];
  for (const [id, n] of Object.entries(now.plays)) {
    const more = n - (old.plays[id] ?? 0);
    const g = game(id) ?? littleGame(id) ?? deckGame(id) ?? (id === COOL.id ? COOL : id === FACTORY.id ? FACTORY : id === RESCUE.id ? RESCUE : id === STORE.id ? STORE : id === CLUB.id ? CLUB : id === BESSIE.id ? BESSIE : id === WEATHER.id ? WEATHER : undefined);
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
  if (fresh(flightKey("k2")) || fresh(flightKey("35"))) out.push({ kind: "learn", line: "Learned four French flying words and the story of Bessie Coleman" });
  const shop = openShop(now.store);
  if (shop && !old.store) out.push({ kind: "make", line: `Opened a store called ${shopName(shop)}` });
  const had = new Set(old.bots.map((b) => openBot(b)?.name));
  for (const b of now.bots.map(openBot)) if (b && !had.has(b.name)) out.push({ kind: "make", line: `Built a robot and named it ${NAMES[b.name]}` });
  const [was, is] = [levelOf(totalPoints(old.points)).level, levelOf(totalPoints(now.points)).level];
  if (is > was) out.push({ kind: "play", line: `Reached level ${is}` });
  return out;
}

/** Their strongest and quietest buckets, for the weekly email. */
export const topBucket = (s: LulaSave) => [...BUCKETS].sort((a, b) => s.points[b.id] - s.points[a.id])[0];
