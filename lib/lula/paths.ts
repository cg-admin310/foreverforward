// Learning paths. Each one strings together things that already exist (a
// game to warm up, a course to learn it, something real to do with it) so a
// kid always has a next step. One path per subject, per school.
//
// A step is only a pointer. Its name, link, points and whether it's done all
// come from the thing it points at, so nothing here can drift from the page.

import { ACADEMY, COURSE_POINTS, LESSON_POINTS } from "./academy";
import type { BucketId } from "./buckets";
import { GAMES, PROJECT_POINTS, PROJECTS } from "./catalog";
import { EXHIBITS, MAKER_POINTS, makerKey } from "./museum";
import type { LulaSave } from "./save";
import type { School } from "./school";
import { WONDER_POINTS, WONDERS, wonderHref, wonderKey } from "./wonder";

export type StepKind = "game" | "course" | "project" | "wonder" | "maker";
export type StepRef = [StepKind, string];
export interface Path {
  id: string;
  school: Exclude<School, "elementary">;
  bucket: BucketId;
  name: string;
  line: string;
  steps: StepRef[];
}

const g = (id: string): StepRef => ["game", id];
const c = (id: string): StepRef => ["course", id];
const p = (id: string): StepRef => ["project", id];
const w = (id: string): StepRef => ["wonder", id];
const m = (id: string): StepRef => ["maker", id];

export const PATHS: Path[] = [
  { id: "m-math", school: "middle", bucket: "math", name: "Numbers that do things", line: "Fractions and odds, then a game you built and a day out you priced.", steps: [g("grid-race"), g("loop-lab"), w("odds"), c("make-game"), g("bank-shot"), m("west"), p("budget"), p("scale-room")] },
  { id: "m-words", school: "middle", bucket: "words", name: "Read it, cut it, print it", line: "Find the proof in what you read. Then write something people finish.", steps: [g("signal-split"), g("on-beat"), c("read-deep"), g("trim-it"), p("review"), p("newspaper")] },
  { id: "m-science", school: "middle", bucket: "science", name: "How things work", line: "Gravity, machines that learn, and a bridge you break on purpose.", steps: [g("launch-window"), c("ai-learning"), g("food-web"), m("lawson"), m("dean"), p("bridge"), p("chain")] },
  { id: "m-talk", school: "middle", bucket: "talk", name: "Say it so it lands", line: "Handle the group chat, find a fair deal, and ask somebody their story.", steps: [g("say-it-straight"), w("change"), g("meet-in-the-middle"), p("interview"), p("teach-it")] },
  { id: "m-mind", school: "middle", bucket: "mind", name: "Run your day", line: "Slow down, lock in, and find out what sleep does for you.", steps: [g("reset"), g("eyes-on"), p("week-log"), p("playlist")] },
  { id: "h-math", school: "high", bucket: "math", name: "Money math", line: "Rent, a paycheck, two phone plans and a raffle. Work out what each is really worth.", steps: [w("rent"), c("paycheck"), c("lines-predict"), w("bank"), c("chance-risk"), m("johnson"), p("budget"), p("sunset")] },
  { id: "h-words", school: "high", bucket: "words", name: "Make your case", line: "Spot a weak argument, build a strong one, and put it in print.", steps: [g("trim-it"), c("argue-data"), c("who-wants-what"), p("review"), p("newspaper"), p("patent")] },
  { id: "h-science", school: "high", bucket: "science", name: "Forces and machines", line: "Why speed costs so much, how people built around it, and the code in your cells.", steps: [g("launch-window"), c("stopping-power"), g("bank-shot"), m("morgan"), g("food-web"), c("family-code"), m("thomas"), p("speaker"), p("wifi-map")] },
  { id: "h-talk", school: "high", bucket: "talk", name: "Get in the door", line: "Interviews, asking for what you need, and getting something fixed.", steps: [g("say-it-straight"), c("talk-your-way-in"), g("meet-in-the-middle"), p("fix-it"), p("interview")] },
  { id: "h-mind", school: "high", bucket: "mind", name: "Run your own brain", line: "Stress, sleep, focus and big decisions. Then a week of proof.", steps: [g("reset"), c("run-your-brain"), g("eyes-on"), c("good-call"), p("week-log"), p("playlist")] },
];

export interface Step {
  kind: StepKind;
  id: string;
  /** What a kid calls this kind of thing. */
  what: string;
  name: string;
  href: string;
  /** How long, or how much there is. */
  size: string;
  points: number;
  done: boolean;
}

/** Looks a step up. Null if what it points at is gone, which check:paths catches. */
export function step([kind, id]: StepRef, save: LulaSave): Step | null {
  if (kind === "game") {
    const x = GAMES.find((v) => v.id === id);
    return x ? { kind, id, what: "Game", name: x.name, href: `/lula/play/${id}`, size: x.minutes, points: 0, done: (save.plays[id] ?? 0) > 0 } : null;
  }
  if (kind === "course") {
    const x = ACADEMY.find((v) => v.id === id);
    return x ? { kind, id, what: "Course", name: x.name, href: `/lula/learn/${id}`, size: `${x.lessons.length} lessons`, points: x.lessons.length * LESSON_POINTS + COURSE_POINTS, done: save.done.includes(`course:${id}`) } : null;
  }
  if (kind === "project") {
    const x = PROJECTS.find((v) => v.id === id);
    return x ? { kind, id, what: "Project", name: x.name, href: `/lula/projects#${id}`, size: x.time, points: PROJECT_POINTS, done: save.done.includes(`p:${id}`) } : null;
  }
  if (kind === "wonder") {
    const x = WONDERS.find((v) => v.id === id);
    return x ? { kind, id, what: "Question", name: x.q, href: wonderHref(x), size: "10 min", points: WONDER_POINTS, done: save.done.includes(wonderKey(id)) } : null;
  }
  const x = EXHIBITS.find((v) => v.id === id);
  return x ? { kind, id, what: "Invention", name: `${x.name}: ${x.title}`, href: `/lula/makers/${id}`, size: "10 min", points: MAKER_POINTS, done: save.done.includes(makerKey(id)) } : null;
}

export const pathsFor = (school: School | null) => PATHS.filter((v) => v.school === (school === "high" ? "high" : "middle"));
export const stepsOf = (path: Path, save: LulaSave) => path.steps.map((s) => step(s, save)).filter((s): s is Step => !!s);

export interface Progress {
  path: Path;
  steps: Step[];
  done: number;
  /** The first step that isn't done. Null when the path is finished. */
  next: Step | null;
}
export function progress(path: Path, save: LulaSave): Progress {
  const steps = stepsOf(path, save);
  return { path, steps, done: steps.filter((s) => s.done).length, next: steps.find((s) => !s.done) ?? null };
}

/**
 * What to do after finishing something: the next step that isn't done on a
 * path it belongs to. Their own school's path wins when it's on both.
 */
export function nextAfter(kind: StepKind, id: string, save: LulaSave, school: School | null): { path: Path; next: Step } | null {
  const own = school === "high" ? "high" : "middle";
  const on = PATHS.filter((v) => v.steps.some(([k, i]) => k === kind && i === id)).sort((a, b) => Number(b.school === own) - Number(a.school === own));
  for (const path of on) {
    const at = path.steps.findIndex(([k, i]) => k === kind && i === id);
    const steps = path.steps.map((s) => step(s, save));
    const next = [...steps.slice(at + 1), ...steps.slice(0, at)].find((s) => s && !s.done);
    if (next) return { path, next };
  }
  return null;
}
