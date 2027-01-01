"use client";

// One sitting: a day's lesson, the quick look that finds their start, or a
// check. It keeps their place, brings back what they missed at the end, and
// records one finish.

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useTop } from "@/components/lula/little/use-top";
import { missedOf } from "@/lib/lula/learning";
import type { Way } from "@/lib/lula/little/listen";
import { hush, say } from "@/lib/lula/little/say";
import { wordId, type WordId, type WordNote } from "@/lib/lula/little/word-list";
import { award, changeTrack, markStart, noteWords, syncNow } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { graded, shortName, stepName, type Lesson, type Step } from "@/lib/lula/tracks/plan";
import { areaOf, lastStart, nextStart, noteDue, STAGES, trackName, WEEK, weekOf, type Track, type TrackId } from "@/lib/lula/tracks/track";
import { today } from "@/lib/lula/wallet";
import { Aloud, btn, Num, Pick, Rush, Spell, Teach, type Answer } from "./steps";

interface Kept { at: number; seen: Record<number, [first: 0 | 1, help: 0 | 1]>; again: number[] }
const FRESH: Kept = { at: 0, seen: {}, again: [] };
/** Where they left off, on this device. Step numbers and right or not, never what they typed or said. */
function keptAt(key: string, steps: number): Kept {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null") as Kept | null;
    return v && Number.isInteger(v.at) && Array.isArray(v.again) && v.at < steps + v.again.length && v.again.every((i) => i >= 0 && i < steps) && v.seen && typeof v.seen === "object" ? v : FRESH;
  } catch {
    return FRESH;
  }
}
const START_WORDS = { find: "Let's find your start. Do your best, and it's fine if some are hard.", before: "First check. Ten questions to see what you already know.", after: "Last check. Ten new questions to see how much you grew." };
export interface Result { kind: Lesson["kind"]; right: number; of: number; missed: string[] }

export function Day({ id, t, lesson, practice, little, way, onDone, onLeave }: { id: TrackId; t: Track; lesson: Lesson; /** The week it's extra practice for. */ practice?: number; little: boolean; way: Way | null; onDone: (r: Result) => void; onLeave: () => void }) {
  const { steps, kind } = lesson;
  const test = kind !== "day";
  const day = t.days.length;
  const key = `lula:track:${id}:${t.at}:${practice === undefined ? (kind === "day" || kind === "check" ? day : kind) : `x${practice}`}`;
  const [kept, setKept] = useState<Kept>(() => (practice === undefined ? keptAt(key, steps.length) : FRESH));
  const [begun, setBegun] = useState(!(kind in START_WORDS) || kept.at > 0);
  const order = [...steps.keys(), ...kept.again];
  const at = Math.min(kept.at, order.length - 1);
  const i = order[at], retry = at >= steps.length;
  const ended = useRef(false);
  const top = useTop<HTMLDivElement>(at);
  useEffect(() => hush, []);
  const helps = useRef(0);
  const heard = useRef<Record<number, [number, number]>>({});
  const noted = useRef(new Map<WordId, WordNote>());
  const note = useCallback((kindOf: "r" | "s", list: [string, WordNote][]) => {
    const fresh = list.flatMap(([w, n]): [WordId, WordNote][] => {
      if (!w) return [];
      const wid = wordId(kindOf, w), had = noted.current.get(wid);
      // Once a word is tapped or missed, getting it right after that isn't "without help".
      if (had && (had !== "right" || n === "right")) return [];
      noted.current.set(wid, n);
      return [[wid, n]];
    });
    noteWords(fresh);
  }, []);
  const readWords = useCallback((list: [string, WordNote][]) => { if (little) note("r", list); }, [note, little]);
  const onHeard = useCallback((n: number, of: number) => { heard.current[at] = [Math.max(n, heard.current[at]?.[0] ?? 0), of]; }, [at]);

  function finish(seen: Kept["seen"]) {
    if (ended.current) return;
    ended.current = true;
    try { localStorage.removeItem(key); } catch {}
    const marks = steps.flatMap((s, n) => (graded(s) ? [{ s, n, first: !!seen[n]?.[0] }] : []));
    const right = marks.filter((m) => m.first).length, of = marks.length;
    const missed = marks.filter((m) => !m.first).map((m) => stepName(m.s));
    const title = `${trackName(id)} track`, page = `track:${id}:${t.at}:`;
    const ears = Object.values(heard.current);
    const extra = {
      ...(helps.current ? { hints: helps.current } : {}),
      ...(ears.length ? { heard: ears.reduce((n, e) => n + e[0], 0), heardOf: ears.reduce((n, e) => n + e[1], 0) } : {}),
      ...missedOf(missed),
    };
    const { bucket, name } = areaOf(id);
    if (kind === "find") {
      // Every pair they got right moves the start up one stage.
      let stage = 0;
      while (stage < STAGES && seen[stage * 2]?.[0] && seen[stage * 2 + 1]?.[0]) stage++;
      changeTrack(id, (x) => (x.at === t.at && x.from < 0 ? { ...x, from: Math.min(lastStart(x.len), Math.max(stage, nextStart(x))) } : x));
    } else if (practice !== undefined) award(bucket, 5 + right, { title, skill: lesson.about, level: "Extra practice", mode: "Track practice", right, of, page: `${page}x${practice}w`, ...extra });
    else if (kind === "before" || kind === "after") {
      award(bucket, 10 + right, { title, skill: name, level: lesson.name, mode: "Track check", right, of, page: page + kind, ...extra });
      changeTrack(id, (x) => (x.at === t.at ? { ...x, [kind]: [right, of] } : x));
    } else {
      award(bucket, 10 + right, { title, skill: lesson.about, level: lesson.name, mode: kind === "check" ? "Track week" : "Track day", right, of, page: `${page}${day + 1}d`, ...extra });
      const all = new Map<string, boolean>();
      for (const m of marks) if ("key" in m.s && m.s.key) all.set(m.s.key, (all.get(m.s.key) ?? true) && m.first);
      changeTrack(id, (x) => {
        if (x.at !== t.at || x.days.length !== day || x.days.includes(today())) return x;
        return {
          ...x,
          days: [...x.days, today()],
          due: [...all].reduce((due, [k, ok]) => noteDue(due, k, ok, day), x.due),
          weeks: kind === "check" ? { ...x.weeks, [weekOf(x, day)]: [right, of] } : x.weeks,
        };
      });
    }
    if (practice === undefined) markStart(`t:${id}`, 0, steps.length);
    void syncNow();
    sfx.win();
    onDone({ kind, right, of, missed: [...new Set(marks.filter((m) => !m.first).map((m) => shortName(m.s)))] });
  }
  function next(a?: Answer) {
    const s = steps[i];
    const seen = { ...kept.seen };
    let again = kept.again;
    if (a?.help) helps.current++;
    if (a && !retry) {
      seen[i] = [a.first ? 1 : 0, a.help ? 1 : 0];
      if (!a.first && !test) again = [...again, i];
      const level: WordNote = a.help ? "help" : a.first ? "right" : "miss";
      if (s.k === "spell") note("s", [[s.word, level]]);
      if (s.k === "pick" && little && s.hear && !s.line) note("r", [[s.hear, level]]);
    }
    // Finding their start ends at the first pair that's too hard.
    const stuck = kind === "find" && i % 2 === 1 && !(seen[i][0] && seen[i - 1]?.[0]);
    if (stuck || at + 1 >= steps.length + again.length) return finish(seen);
    const k = { at: at + 1, seen, again };
    setKept(k);
    if (practice === undefined) {
      try { localStorage.setItem(key, JSON.stringify(k)); } catch {}
      if (kind === "day" || kind === "check") markStart(`t:${id}`, Math.min(at + 1, steps.length - 1), steps.length);
    }
  }

  const s: Step = steps[i];
  const show: Step = retry && s.k === "spell" ? { ...s, look: false } : s;
  const props = { little, test, way, onNext: next };
  return (
    <div ref={top} className="trk scroll-mt-20">
      <div className="mx-auto min-h-[calc(100svh-5rem)] max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="mb-7 flex items-center gap-4">
          <button type="button" aria-label="Back to my track" className={little ? "little-round" : "trk-key"} onClick={onLeave}><ArrowLeft className="h-6 w-6" aria-hidden /></button>
          {begun && kind !== "find" && (
            <div className="trk-bar" role="img" aria-label={`Step ${at + 1} of ${order.length}`}>
              {order.map((_, n) => <span key={n} data-s={n < at ? "done" : n === at ? "now" : undefined} />)}
            </div>
          )}
          <p className="ml-auto shrink-0 font-bold">{lesson.name}</p>
        </div>
        {!begun ? (
          <Begin line={START_WORDS[kind as keyof typeof START_WORDS]} little={little} onGo={() => setBegun(true)} />
        ) : (
          <div key={at}>
            {retry && show.k !== "teach" && <p className="mb-3 text-center text-lg font-bold">One more try</p>}
            {show.k === "teach" && <Teach {...props} s={show} />}
            {show.k === "pick" && <Pick {...props} s={show} />}
            {show.k === "type" && <Num {...props} s={show} />}
            {show.k === "spell" && <Spell {...props} s={show} />}
            {show.k === "aloud" && <Aloud {...props} s={show} onWords={readWords} onHeard={onHeard} />}
            {show.k === "rush" && <Rush id={id} week={weekOf(t, day)} seed={t.at + day * 7919} little={little} onNext={() => next()} />}
          </div>
        )}
      </div>
    </div>
  );
}
function Begin({ line, little, onGo }: { line: string; little: boolean; onGo: () => void }) {
  useEffect(() => { if (little) say(line); }, [line, little]);
  return (
    <div className="py-10 text-center">
      <h1 className="mx-auto max-w-2xl text-balance text-3xl font-bold leading-tight sm:text-4xl">{line}</h1>
      <button type="button" className={`${btn(little)} mt-8`} onClick={onGo}>Start</button>
    </div>
  );
}
export const isCheckDay = (day: number) => day % WEEK === WEEK - 1;
