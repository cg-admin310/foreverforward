"use client";

// Omarian's Robot Factory. Somebody needs a job done. A kid builds the robot,
// loads it, tests it and watches what happens. When it doesn't work, the same
// robot comes back to the workshop to be fixed. When it does, they keep it.

import { ArrowLeft, Check, Minus, Plus, Volume2 } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ARMS, CELL, COST, costOf, FACTORY, FEET, fixAt, HIGH, HOLDS, jobKey, learned, LOW, makeJob, MOST_CELLS, NAMES, openBot, order, ORDERS, ready, saw, test, USES, type Feet, type Grade, type Job, type Outcome, type Robot, type Slot, type Why } from "@/lib/lula/little/factory";
import { hush, say } from "@/lib/lula/little/say";
import { award, countPlay, doneOnce, keepBot, noteSkills, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { useToy } from "@/components/lula/little/sync/toy-kit";
import type { Phase } from "./stage";

const Stage = dynamic(() => import("./stage"), { ssr: false });
const Parade = dynamic(() => import("./parade"), { ssr: false });
const pic = (n: string) => `/images/lula/factory/${n}.webp`;
const GRADE = "lula:factory-grade";
const DEMO: Robot[] = [{ feet: 0, head: 1, body: 1, reach: 5, rack: 0, cells: 0, name: 0 }, { feet: 1, head: 0, body: 0, reach: 5, rack: 1, cells: 0, name: 0 }, { feet: 2, head: 2, body: 2, reach: 5, rack: 0, cells: 0, name: 0 }];
const SLOT: Record<Slot, string> = { feet: "Feet", rack: "Rack", arm: "Arm", power: "Power", look: "Looks" };
const HEADS = ["Sunny head", "Cat head", "Goggle head"];
const BODIES = ["White body", "Green body", "Round body"];

export function Factory() {
  const save = useLula();
  const [grade, setGrade] = useState<Grade>(1);
  const [play, setPlay] = useState<{ job: Job; old?: Robot; key: number } | null>(null);
  // They picked this job from down the page. Start back at the top, so they see who's talking.
  const run = play?.key;
  useEffect(() => {
    if (run) scrollTo(0, 0);
  }, [run]);
  useEffect(() => {
    // Remembered on this device only. The server can't know it, so it's read after the page is up.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem(GRADE) === "2") setGrade(2);
    return hush;
  }, []);
  const bots = save.bots.map(openBot).filter((b): b is Robot => !!b);
  const start = (id: string, old?: Robot) => {
    const job = makeJob(order(id)!);
    sfx.right();
    setPlay({ job, old, key: Date.now() });
    say(job.ask);
  };
  if (play)
    return (
      <Work
        key={play.key}
        job={play.job}
        old={play.old}
        taken={bots.map((b) => b.name)}
        onLeave={() => (hush(), setPlay(null))}
        onNext={(old) => {
          const list = ORDERS.filter((o) => o.grade === play.job.grade);
          start(list[(list.findIndex((o) => o.id === play.job.id) + 1) % list.length].id, old);
        }}
      />
    );
  return (
    <Board
      grade={grade}
      bots={bots}
      done={save.done}
      onGrade={(g) => {
        setGrade(g);
        sfx.tick();
        try {
          localStorage.setItem(GRADE, String(g));
        } catch {}
      }}
      onStart={start}
    />
  );
}

/* ---------- the job board ---------- */

function Board({ grade, bots, done, onGrade, onStart }: { grade: Grade; bots: Robot[]; done: string[]; onGrade: (g: Grade) => void; onStart: (id: string, old?: Robot) => void }) {
  const { can, calm, awake, boxRef, onReady } = useToy();
  const [mine, setMine] = useState<number | null>(null);
  const jobs = ORDERS.filter((o) => o.grade === grade);
  const next = jobs.find((o) => !done.includes(jobKey(o)))?.id;
  const shown = bots.length ? bots : DEMO;
  const old = bots.find((b) => b.name === mine);
  const hello = bots.length ? "Welcome back! Pick a robot you built, or start with a new one. Then pick a job." : "I'm Omarian. People need robots, and I can't build them all by myself. Pick a job and let's go!";
  return (
    <div className="fac-board">
      <div ref={boxRef} className="fac-parade" style={{ ["--of" as string]: shown.length }}>
        {can && <Parade bots={shown} still={calm} awake={awake} onReady={onReady} />}
        <div className="fac-title">
          <Link href="/lula/little" className="little-round fac-back" aria-label="Back to LULA Littles">
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{FACTORY.name}</h1>
        </div>
        {bots.length > 0 && (
          <div className="fac-names" role="group" aria-label="Pick a robot to use">
            {bots.map((b) => (
              <button key={b.name} type="button" aria-pressed={mine === b.name} onClick={() => (sfx.beep(), setMine(mine === b.name ? null : b.name))}>
                {NAMES[b.name]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
        <Omarian text={old ? `${NAMES[old.name]} is ready to work. You can change any part. What's the job?` : hello} />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-3xl sm:text-4xl">Who needs a robot?</h2>
          <div className="fac-grades" role="group" aria-label="Your grade">
            {([1, 2] as const).map((g) => (
              <button key={g} type="button" aria-pressed={grade === g} onClick={() => onGrade(g)}>
                {g === 1 ? "1st grade" : "2nd grade"}
              </button>
            ))}
          </div>
        </div>
        <ol className="mt-5 grid gap-3">
          {jobs.map((o, i) => (
            <li key={o.id}>
              <button type="button" className="fac-job" data-next={o.id === next} onClick={() => onStart(o.id, old)}>
                <span className="fac-num">{done.includes(jobKey(o)) ? <Check className="h-8 w-8" strokeWidth={4} aria-label="Done" /> : i + 1}</span>
                <span className="flex-1">
                  <strong>{o.title}</strong>
                  <span>{o.about}</span>
                </span>
                <Road road={o.make(() => 0.4).road} />
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-3xl text-lg">
          <strong>For the grown-up next to them:</strong> the first set practices matching parts to a job, counting to 5 and comparing heights. The second adds measuring to an exact number, counting by 5s and staying inside a budget. Numbers change every time. A robot that doesn&apos;t work comes back to be fixed, as many times as it takes.
        </p>
      </div>
    </div>
  );
}

function Omarian({ text, small }: { text: string; small?: boolean }) {
  return (
    <div className={cn("fac-omarian", small && "is-small")}>
      <span className="fac-face">
        <Image src="/images/lula/players/omarian-front.webp" alt="Omarian" width={400} height={800} unoptimized />
      </span>
      <p aria-live="polite">{text}</p>
      <button type="button" className="little-round" aria-label="Hear it" onClick={() => say(text, true)}>
        <Volume2 className="h-7 w-7" aria-hidden />
      </button>
    </div>
  );
}

const TILE_NAME = { road: "road", mud: "mud", pond: "stones over water" } as const;
/** The road ahead, one square at a time. */
function Road({ road, at = -1 }: { road: Job["road"]; at?: number }) {
  return (
    <span className="fac-road" role="img" aria-label={`The road: ${road.map((t) => TILE_NAME[t]).join(", ")}`}>
      {road.map((t, i) => (
        <span key={i} data-is={t} data-at={i === at} data-past={i < at} />
      ))}
    </span>
  );
}

/* ---------- one job, from building to testing ---------- */

type Part = { id: string; name: string; art?: string; tall?: number; cost?: number; on: boolean; robot: Robot; swatch?: string };

function Work({ job, old, taken, onLeave, onNext }: { job: Job; old?: Robot; taken: number[]; onLeave: () => void; onNext: (r: Robot) => void }) {
  const { can, calm, awake, ready: up, boxRef, onReady } = useToy();
  const [robot, setRobot] = useState<Robot>(() => ready(job, old));
  const [phase, setPhase] = useState<Phase>("build");
  const [tab, setTab] = useState<Slot>(job.open[0]);
  const [glow, setGlow] = useState<Slot | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [trip, setTrip] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [over, setOver] = useState(false);
  const [square, setSquare] = useState(-1);
  const [dropped, setDropped] = useState(0);
  const [misses, setMisses] = useState<Why[]>([]);
  const [line, setLine] = useState(job.ask);
  const [named, setNamed] = useState<Robot | null>(null);
  const [touched, setTouched] = useState(false);
  const [drag, setDrag] = useState<{ art: string; x: number; y: number } | null>(null);
  const spin = useRef(0);
  const from = useRef<[number, number] | null>(null);
  const hand = useRef<HTMLButtonElement>(null);
  const block = useRef(40);
  const grab = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const pull = useRef<{ y: number; reach: number } | null>(null);
  const turn = useRef<number | null>(null);
  const skipClick = useRef(false);

  const speak = useCallback((t: string) => (setLine(t), say(t)), []);
  const change = (r: Robot, sound: () => void = sfx.snap) => {
    if (JSON.stringify(r) === JSON.stringify(robot)) return;
    setRobot(r);
    setTouched(true);
    sound();
  };
  const price = job.budget !== undefined;
  const cost = costOf(robot);
  const tabs: Slot[] = [...job.open, "look"];
  const open = (t: Slot) => {
    setTab(t);
    setGlow(null);
    sfx.tick();
  };

  const parts: Part[] =
    tab === "feet"
      ? FEET.map((name, i) => ({ id: name, name, art: pic(["wheels", "tracks", "legs"][i]), cost: COST.feet[i], on: robot.feet === i, robot: { ...robot, feet: i as Feet } }))
      : tab === "rack"
        ? HOLDS.map((n, i) => ({ id: `r${n}`, name: `Holds ${n}`, art: pic(`rack${i}`), cost: COST.rack[i], on: robot.rack === i, robot: { ...robot, rack: i } }))
        : tab === "arm" && job.grade === 1
          ? ARMS.map((n, i) => ({ id: `a${n}`, name: ["Short", "Long", "Longest"][i], art: pic(`arm${i}`), tall: [0.5, 0.72, 1][i], on: robot.reach === n, robot: { ...robot, reach: n } }))
          : tab === "look"
            ? [...HEADS.map((name, i): Part => ({ id: name, name, on: robot.head === i, robot: { ...robot, head: i }, swatch: ["#ffbe3d", "#3f8fe0", "#f7efe0"][i] })), ...BODIES.map((name, i): Part => ({ id: name, name, on: robot.body === i, robot: { ...robot, body: i }, swatch: ["#f7efe0", "#2fb59b", "#3f8fe0"][i] }))]
            : [];

  const reachTo = (n: number) => {
    const goal = Math.max(LOW, Math.min(HIGH, Math.round(n)));
    const r = job.grade === 1 ? [...ARMS].sort((a, b) => Math.abs(a - goal) - Math.abs(b - goal))[0] : goal;
    if (r !== robot.reach) change({ ...robot, reach: r }, sfx.tick);
  };

  function toLoad() {
    const t = test(job, robot, job.need);
    if (!t.ok && t.why === "budget") {
      setMisses([...misses, "budget"]);
      sfx.wrong();
      return speak(saw("budget", job, robot, 0, false));
    }
    setPhase("load");
    setLoaded(0);
    setTrip(trip + 1);
    setOutcome(null);
    setOver(false);
    setSquare(-1);
    setDropped(0);
    speak(job.need === 1 ? "Put the package on, then send it off!" : `Load it up. They need ${job.need}. Count them!`);
  }
  function add() {
    if (loaded >= HOLDS[robot.rack]) {
      sfx.wrong();
      return speak(`It's full. This rack holds ${HOLDS[robot.rack]}.`);
    }
    setLoaded(loaded + 1);
    sfx.snap();
  }
  function go() {
    setOutcome(test(job, robot, loaded));
    setPhase("run");
    setLine("Here it goes!");
    hush();
  }
  const onSquare = useCallback((i: number) => (setSquare(i), sfx.tick()), []);
  const onDrop = useCallback((n: number) => (setDropped(n), sfx.right()), []);
  function onEnd() {
    setOver(true);
    if (!outcome) return;
    if (outcome.ok) {
      const seen = learned(job, robot, misses);
      noteSkills(seen);
      countPlay(FACTORY.id);
      doneOnce(jobKey(job));
      award("science", 10, { title: FACTORY.name, skill: FACTORY.skill, level:"Grade "+job.grade });
      if (seen.some(([id]) => id !== "match" && id !== "fix")) award("math", 10, { title: FACTORY.name, skill: "Measurement and numbers", level:"Grade "+job.grade, mode:"Second subject" });
      if (old) {
        const kept = { ...robot, name: old.name };
        keepBot(kept);
        setNamed(kept);
      }
      sfx.win();
      return speak(job.thanks);
    }
    setMisses([...misses, outcome.why]);
    speak(saw(outcome.why, job, robot, loaded, misses.includes(outcome.why)));
  }
  function fix() {
    if (!outcome || outcome.ok) return;
    const where = fixAt(outcome.why, job, robot);
    setOver(false);
    if (where === "load") return toLoad();
    setPhase("build");
    setTab(where);
    setGlow(where);
    sfx.tick();
  }

  const won = over && outcome?.ok;
  const power = job.open.includes("power");
  const left = robot.cells * CELL - Math.max(0, square + 1) * USES[robot.feet];

  return (
    <div className="fac">
      <div className="fac-head">
        <button type="button" className="little-round" aria-label="Back to the jobs" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <Omarian text={line} small />
      </div>
      <div
        ref={boxRef}
        className={cn("fac-stage", phase !== "build" && "is-out", drag && "is-catching")}
        onPointerDown={(e) => {
          if (phase !== "build") return;
          turn.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (turn.current === null) return;
          spin.current += (e.clientX - turn.current) * 0.012;
          turn.current = e.clientX;
        }}
        onPointerUp={() => (turn.current = null)}
        onPointerCancel={() => (turn.current = null)}
      >
        {can && <Stage phase={phase} job={job} robot={robot} loaded={loaded} outcome={outcome} arm={phase === "build" && tab === "arm"} spin={spin} from={from} hand={hand} block={block} trip={trip} onSquare={onSquare} onDrop={onDrop} onEnd={onEnd} still={calm} awake={awake} onReady={onReady} />}
        {can === false && <p className="fac-wait">This one needs 3D, and this computer can&apos;t draw it. A phone or tablet probably can.</p>}
        {can && !up && <p className="fac-wait">Opening the workshop…</p>}
        <div className="fac-map">
          <Road road={job.road} at={phase === "run" ? square : -1} />
          {job.shelf && <span className="fac-up">{job.shelf} up</span>}
          {phase === "run" && power && <span className="fac-up is-power">{Math.max(0, left)} power left</span>}
        </div>
        {phase === "run" && dropped > 0 && !won && <p key={dropped} className="fac-count" aria-live="polite">{dropped}</p>}
        <button
          ref={hand}
          type="button"
          className="fac-hand"
          hidden={phase !== "build" || tab !== "arm"}
          role="slider"
          aria-label="Lift the hand"
          aria-orientation="vertical"
          aria-valuemin={LOW}
          aria-valuemax={HIGH}
          aria-valuenow={robot.reach}
          aria-valuetext={`${robot.reach} blocks`}
          onPointerDown={(e) => {
            e.stopPropagation();
            pull.current = { y: e.clientY, reach: robot.reach };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (pull.current) reachTo(pull.current.reach + (pull.current.y - e.clientY) / block.current);
          }}
          onPointerUp={() => (pull.current = null)}
          onPointerCancel={() => (pull.current = null)}
          onKeyDown={(e) => {
            const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
            if (!by) return;
            e.preventDefault();
            if (job.grade === 1) reachTo(ARMS[Math.max(0, Math.min(2, ARMS.indexOf(robot.reach as 4) + by))]);
            else reachTo(robot.reach + by);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v18M7.500 7.500 12 3l4.500 4.500M7.500 16.500 12 21l4.500-4.500" />
          </svg>
        </button>
      </div>

      <div className="fac-tray">
        {phase === "build" && (
          <>
            <div className="fac-tabs" role="group" aria-label="Kinds of parts">
              {tabs.map((t) => (
                <button key={t} type="button" aria-pressed={tab === t} data-glow={glow === t} onClick={() => open(t)}>
                  {SLOT[t]}
                </button>
              ))}
            </div>
            <div className="fac-parts" data-many={tab === "look"}>
              {parts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="fac-part"
                  aria-pressed={p.on}
                  onPointerDown={(e) => {
                    if (!p.art) return;
                    grab.current = { x: e.clientX, y: e.clientY, moved: false };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const g = grab.current;
                    if (!g || !p.art) return;
                    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9) return;
                    g.moved = true;
                    setDrag({ art: p.art, x: e.clientX, y: e.clientY });
                  }}
                  onPointerUp={(e) => {
                    const g = grab.current;
                    grab.current = null;
                    setDrag(null);
                    if (!g?.moved) return;
                    skipClick.current = true;
                    setTimeout(() => (skipClick.current = false), 60);
                    const box = boxRef.current!.getBoundingClientRect();
                    if (e.clientY > box.bottom) return sfx.off();
                    // It starts from under the finger.
                    from.current = [(e.clientX - box.left - box.width / 2) / (block.current / 0.25), (box.top + box.height * 0.6 - e.clientY) / (block.current / 0.25)];
                    change(p.robot);
                  }}
                  onPointerCancel={() => ((grab.current = null), setDrag(null))}
                  onClick={() => {
                    if (skipClick.current) return;
                    from.current = null;
                    change(p.robot);
                  }}
                >
                  {p.art ? <Image src={p.art} alt="" width={200} height={200} unoptimized draggable={false} style={p.tall ? { height: `${p.tall * 100}%` } : undefined} /> : <span className="fac-swatch" data-head={HEADS.includes(p.name)} style={{ background: p.swatch }} />}
                  <span>{p.name}</span>
                  {price && p.cost !== undefined && <span className="fac-cost" aria-label={`Costs ${p.cost} gears`}>{p.cost}</span>}
                </button>
              ))}
              {tab === "arm" && job.grade === 2 && (
                <div className="fac-dial">
                  <button type="button" className="little-round" aria-label="One block lower" disabled={robot.reach <= LOW} onClick={() => reachTo(robot.reach - 1)}>
                    <Minus className="h-8 w-8" strokeWidth={3.5} aria-hidden />
                  </button>
                  <p>
                    <strong>{robot.reach}</strong> blocks{price && <span className="fac-cost" aria-label={`Costs ${COST.arm(robot.reach)} gears`}>{COST.arm(robot.reach)}</span>}
                  </p>
                  <button type="button" className="little-round" aria-label="One block higher" disabled={robot.reach >= HIGH} onClick={() => reachTo(robot.reach + 1)}>
                    <Plus className="h-8 w-8" strokeWidth={3.5} aria-hidden />
                  </button>
                </div>
              )}
              {tab === "power" && (
                <div className="fac-power">
                  <p>
                    {FEET[robot.feet]} use <strong>{USES[robot.feet]}</strong> power on each square. One battery holds <strong>{CELL}</strong>.
                  </p>
                  <div role="group" aria-label={`${robot.cells} batteries`}>
                    {Array.from({ length: MOST_CELLS }, (_, i) => (
                      <button key={i} type="button" data-on={i < robot.cells} aria-label={i < robot.cells ? `Take batteries off, down to ${i}` : `Put on ${i + 1} ${i ? "batteries" : "battery"}`} onClick={() => ((from.current = null), change({ ...robot, cells: i < robot.cells ? i : i + 1 }, i < robot.cells ? sfx.off : sfx.snap))}>
                        <Image src={pic("cell")} alt="" width={90} height={90} unoptimized draggable={false} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="fac-go">
              {price && (
                <p className="fac-gears" data-over={cost > job.budget!} aria-live="polite">
                  <strong>{cost}</strong> of {job.budget} gears
                </p>
              )}
              <button type="button" className="little-btn little-btn-gold" onClick={toLoad}>
                Test it!
              </button>
            </div>
          </>
        )}
        {phase === "load" && (
          <div className="fac-load">
            <button type="button" className="little-round" aria-label="Back to the workshop" onClick={() => (setPhase("build"), sfx.tick())}>
              <ArrowLeft className="h-7 w-7" aria-hidden />
            </button>
            <button type="button" className="fac-crate" onClick={add}>
              <Image src={pic("crate")} alt="" width={160} height={160} unoptimized draggable={false} />
              Add one
            </button>
            <button type="button" className="little-btn little-btn-plain" disabled={!loaded} onClick={() => (setLoaded(loaded - 1), sfx.off())}>
              Take one off
            </button>
            <button type="button" className="little-btn little-btn-gold" disabled={!loaded} onClick={go}>
              Go!
            </button>
          </div>
        )}
        {phase === "run" && !over && (
          <div className="fac-load">
            <p className="fac-watch">Watch closely…</p>
            <button type="button" className="little-btn little-btn-plain" onClick={() => sfx.beep()}>
              Beep the horn
            </button>
          </div>
        )}
        {over && outcome && !outcome.ok && (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={fix}>
              {fixAt(outcome.why, job, robot) === "load" ? "Load it again" : "Go fix it"}
            </button>
          </div>
        )}
        {won && !named && <NameIt taken={taken} onPick={(name) => { const r = { ...robot, name }; keepBot(r); setNamed(r); sfx.beep(); speak(`${NAMES[name]}! Great name. ${NAMES[name]} is yours to keep.`); }} />}
        {won && named && (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" onClick={() => onNext(named)}>
              Next job with {NAMES[named.name]}
            </button>
            <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
              All the jobs
            </button>
            <Link href="/lula/little/planet" className="little-btn little-btn-plain">
              See {NAMES[named.name]} on my planet
            </Link>
          </div>
        )}
      </div>
      {drag && <Image src={drag.art} alt="" width={150} height={150} unoptimized className="fac-ghost" style={{ left: drag.x, top: drag.y }} />}
    </div>
  );
}

function NameIt({ taken, onPick }: { taken: number[]; onPick: (i: number) => void }) {
  const [page, setPage] = useState(0);
  const free = NAMES.map((_, i) => i).filter((i) => !taken.includes(i));
  const pages = Math.ceil(free.length / 4);
  return (
    <div className="fac-load">
      <p className="fac-ask">What&apos;s its name?</p>
      {free.slice(page * 4, page * 4 + 4).map((i) => (
        <button key={i} type="button" className="little-btn little-btn-gold" onClick={() => onPick(i)}>
          {NAMES[i]}
        </button>
      ))}
      {pages > 1 && (
        <button type="button" className="little-btn little-btn-plain" onClick={() => (setPage((page + 1) % pages), sfx.tick())}>
          More names
        </button>
      )}
    </div>
  );
}
