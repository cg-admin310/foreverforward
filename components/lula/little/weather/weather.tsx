"use client";

// The Weather Machine. A kid sets a day, watches what it does to a little
// world, then goes back to any day and changes it. Second graders say what
// they think will happen first.

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Cloud, Droplet, Sun, Volume2, Wind, X } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { hush, say } from "@/lib/lula/little/say";
import { answer, ASKS, DEGREES, DIALS, finished, jobKey, learned, live, makeJob, missed, plan, PLANS, skiesFor, stuck, told, WEATHER, won, type Day, type Dial, type Grade, type Guess, type Host, type Job, type Result, type SkyId, type World } from "@/lib/lula/little/weather";
import { award, countPlay, doneOnce, noteSkills, pickSky, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { useToy } from "@/components/lula/little/sync/toy-kit";

const Stage = dynamic(() => import("./stage"), { ssr: false });
const GRADE = "lula:factory-grade";

export function WeatherMachine() {
  const save = useLula();
  const [grade, setGrade] = useState<Grade>(1);
  const [play, setPlay] = useState<{ job: Job; key: number } | null>(null);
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
  const begin = (id: string) => {
    const job = makeJob(plan(id)!);
    sfx.beep();
    setPlay({ job, key: Date.now() });
    say(job.ask);
  };
  if (play) {
    const list = PLANS.filter((p) => p.grade === play.job.grade);
    const next = list[(list.findIndex((p) => p.id === play.job.id) + 1) % list.length];
    return <Run key={play.key} job={play.job} next={next.title} onLeave={() => (hush(), setPlay(null))} onNext={() => begin(next.id)} />;
  }
  return (
    <Board
      grade={grade}
      done={save.done}
      sky={save.sky}
      onGrade={(g) => {
        setGrade(g);
        sfx.tick();
        try {
          localStorage.setItem(GRADE, String(g));
        } catch {}
      }}
      onStart={begin}
    />
  );
}

/* ---------- every job ---------- */

const FULL: World = { pond: 8, soil: 0, grow: 4, snow: 0, wash: 0, kites: 0, seeds: "stem", rainbow: true, flood: false };
const NICE: Day = { sun: 2, cloud: 1, rain: 0, temp: 2, wind: 0 };

function Board({ grade, done, sky, onGrade, onStart }: { grade: Grade; done: string[]; sky: string; onGrade: (g: Grade) => void; onStart: (id: string) => void }) {
  const { can, calm, awake, boxRef, onReady } = useToy();
  const turn = useRef(0);
  const did = finished(done);
  const jobs = PLANS.filter((p) => p.grade === grade);
  const next = jobs.find((p) => !did.includes(p))?.id;
  const skies = skiesFor(done);
  const left = PLANS.length - did.length;
  const hello = !did.length ? "This is the Weather Machine! Set the sun, the rain and the wind, and see what a day does. Who needs our help first?" : left ? `You helped with ${did.length}! ${left} to go. What should we make it do next?` : "You fixed the weather for everybody! Do any job again. Some of them change.";
  return (
    <div className="fac-board">
      <div ref={boxRef} className="fac-parade wea-parade">
        {can && <Stage job={{ id: "show", goal: { rainbow: did.length ? true : undefined }, plant: did.length ? "sunflower" : undefined, dials: ["cloud"] }} world={FULL} play={null} last={null} day={NICE} won={false} turn={turn} onEnd={() => {}} still={calm} awake={awake} onReady={onReady} />}
        <div className="fac-title">
          <Link href="/lula/little" className="little-round fac-back" aria-label="Back to LULA Littles">
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{WEATHER.name}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
        <Talk who="Kairon" text={hello} />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-3xl sm:text-4xl">Who needs weather?</h2>
          <div className="fac-grades" role="group" aria-label="Your grade">
            {([1, 2] as const).map((g) => (
              <button key={g} type="button" aria-pressed={grade === g} onClick={() => onGrade(g)}>
                {g === 1 ? "1st grade" : "2nd grade"}
              </button>
            ))}
          </div>
        </div>
        <ol className="mt-5 grid gap-3">
          {jobs.map((p, i) => (
            <li key={p.id}>
              <button type="button" className="fac-job" data-next={p.id === next} onClick={() => onStart(p.id)}>
                <span className="fac-num">{did.includes(p) ? <Check className="h-8 w-8" strokeWidth={4} aria-label="Done" /> : i + 1}</span>
                <span className="flex-1">
                  <strong>{p.title}</strong>
                  <span>{p.about}</span>
                </span>
                <span className="wea-uses" aria-hidden>
                  {p.dials.map((d) => (
                    <Mark key={d} dial={d} step={d === "temp" ? 0 : 2} />
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ol>
        {skies.length > 1 && (
          <section className="wea-sky" aria-labelledby="wea-sky">
            <h2 id="wea-sky">The weather on my planet</h2>
            <div role="group" aria-labelledby="wea-sky">
              {skies.map((s) => (
                <button key={s.id} type="button" aria-pressed={(sky || "clear") === s.id} onClick={() => (sfx.snap(), pickSky(s.id as SkyId))}>
                  {s.name}
                </button>
              ))}
            </div>
            <Link href="/lula/little/planet" className="little-btn little-btn-plain">
              See my planet
            </Link>
          </section>
        )}
        <p className="mt-8 max-w-3xl text-lg">
          <strong>For the grown-up next to them:</strong> this is a first science lab. The first set changes one or two things at a time: how rain fills a pond, what a seed needs, when rain turns to snow. The second set adds clouds and a thermometer, and asks for a guess before every day. A day that goes wrong can always be changed. The machine is made up. What the weather does is real, kept simple.
        </p>
      </div>
    </div>
  );
}

const PIC: Record<Host, [src: string, wide: number, css: string]> = { Zai: ["zai-front", 356, "res-face"], Omarian: ["omarian-front", 417, ""], Kairon: ["kairon-front", 413, "sto-face"], Nari: ["nari-front", 417, "clu-face"] };
function Talk({ who, text, small }: { who: Host; text: string; small?: boolean }) {
  const [src, wide, css] = PIC[who];
  return (
    <div className={cn("fac-omarian", small && "is-small")}>
      <span className={cn("fac-face", css)}>
        <Image src={`/images/lula/players/${src}.webp`} alt={who} width={wide} height={1000} unoptimized />
      </span>
      <p aria-live="polite">{text}</p>
      <button type="button" className="little-round" aria-label="Hear it" onClick={() => say(text, true)}>
        <Volume2 className="h-7 w-7" aria-hidden />
      </button>
    </div>
  );
}

/** One setting, as a little picture: how many drops, clouds or gusts. */
function Mark({ dial, step }: { dial: Dial; step: number }) {
  if (dial === "temp") return <span className="wea-mark is-temp">{DEGREES[step]}°</span>;
  const I = { sun: Sun, cloud: Cloud, rain: Droplet, wind: Wind }[dial];
  return (
    <span className="wea-mark" data-dial={dial} data-none={!step}>
      {Array.from({ length: Math.max(1, step) }, (_, i) => (
        <I key={i} strokeWidth={2.6} />
      ))}
    </span>
  );
}

/* ---------- one job ---------- */

function Run({ job, next, onLeave, onNext }: { job: Job; next: string; onLeave: () => void; onNext: () => void }) {
  const { can, calm, awake, ready, boxRef, onReady } = useToy();
  /** What each day is set to. A day they haven't reached yet is empty, unless somebody planned it. */
  const [days, setDays] = useState<Day[]>(job.plan ?? [job.first]);
  const [past, setPast] = useState<Result[]>([]);
  const [now, setNow] = useState<Result | null>(null);
  /** Plays the rest of a planned week without stopping. */
  const [auto, setAuto] = useState(false);
  const [end, setEnd] = useState<"won" | "missed" | null>(null);
  const [line, setLine] = useState(job.ask);
  const [misses, setMisses] = useState(0);
  const tally = useRef({ back: 0, right: 0, guessed: 0, guess: null as Guess | null });
  const turn = useRef(0);
  const lean = useRef<number | null>(null);
  const speak = useCallback((t: string) => (setLine(t), say(t)), []);

  const at = past.length;
  const world = past.at(-1)?.after ?? job.start;
  const day = now?.day ?? days[Math.min(at, days.length - 1)] ?? job.first;
  /** A planned week gets watched once before anybody can change it. */
  const watching = !!job.plan && !misses;

  const set = (dial: Dial, step: number) => {
    if (now || end) return;
    sfx.tick();
    setDays((d) => d.with(at, { ...d[at], [dial]: step }));
  };
  function start(guess: Guess | null, all = false) {
    if (now || end) return;
    hush();
    tally.current.guess = guess;
    setAuto(all);
    sfx.beep();
    setLine(`Day ${at + 1}. Watch what happens!`);
    setNow(live(job, world, days[at]));
  }
  function onEnd() {
    if (!now) return;
    const r = now;
    const list = [...past, r];
    setPast(list);
    setNow(null);
    const what = told(job, r);
    const t = tally.current;
    let lead = "";
    if (t.guess && job.guess) {
      const right = answer(job.guess, r) === t.guess;
      t.guessed++;
      if (right) t.right++;
      lead = right ? "You called it! " : "Surprise! ";
      t.guess = null;
    }
    if (won(job, r.after)) {
      setEnd("won");
      setAuto(false);
      noteSkills(learned(job, t));
      countPlay(WEATHER.id);
      doneOnce(jobKey(job));
      award("science", 10, { title: WEATHER.name, skill: WEATHER.skill, level:job.title, ...(t.guessed ? {right:t.right, of:t.guessed, mode:"Predictions"} : {}) });
      sfx.win();
      return speak(`${lead}${what} ${job.thanks}`);
    }
    if (stuck(r.after) || list.length === job.days) {
      setEnd("missed");
      setAuto(false);
      setMisses(misses + 1);
      return speak(`${lead}${what} ${missed(job, r.after, misses > 0)}`);
    }
    // Tomorrow starts out like today, unless it's been set before.
    if (!days[list.length]) setDays([...days, r.day]);
    if (auto) {
      setLine(`Day ${list.length + 1}. ${what}`);
      return setNow(live(job, r.after, days[list.length]));
    }
    speak(`${lead}${what}`);
  }
  function goBack(i: number) {
    if (now || i >= past.length) return;
    tally.current.back++;
    sfx.off();
    setPast(past.slice(0, i));
    setEnd(null);
    speak(`Back to day ${i + 1}. What do you want to change?`);
  }

  const planned = days.length > at + 1;
  const ask = job.guess && ASKS[job.guess];
  return (
    <div className="fac wea">
      <div className="fac-head">
        <button type="button" className="little-round" aria-label="Back to all the jobs" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <Talk who={job.host} text={line} small />
      </div>
      <div
        ref={boxRef}
        className="fac-stage wea-stage"
        data-sky={sky(job, day)}
        onPointerDown={(e) => {
          lean.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (lean.current === null) return;
          turn.current = Math.max(-0.7, Math.min(0.7, turn.current + (e.clientX - lean.current) * 0.006));
          lean.current = e.clientX;
        }}
        onPointerUp={() => (lean.current = null)}
        onPointerCancel={() => (lean.current = null)}
      >
        {can && <Stage job={job} world={world} play={now} last={past.at(-1) ?? null} day={day} won={end === "won"} turn={turn} onEnd={onEnd} still={calm} awake={awake} onReady={onReady} />}
        {can === false && (
          <div className="fac-wait">
            <p>This one is best in 3D, and this computer can&apos;t draw it. A phone or tablet probably can.</p>
          </div>
        )}
        {can && !ready && <p className="fac-wait">The machine is warming up…</p>}
        <Meter job={job} world={world} />
      </div>

      <div className="fac-tray wea-tray" data-dials={job.dials.length}>
        <ol className="wea-days" aria-label="The days">
          {Array.from({ length: job.days }, (_, i) => {
            const r = past[i];
            const d = r?.day ?? days[i];
            const here = i === at && !end;
            const shown = !!r || (here && !!now) || (!!job.plan && !!d) || (planned && !!d);
            return (
              <li key={i}>
                <button type="button" disabled={!r || !!now || end === "won"} data-now={here} data-went={r ? went(job, r) : undefined} aria-current={here ? "step" : undefined} aria-label={`Day ${i + 1}${shown ? `: ${words(job, d)}` : ""}${r ? `. ${told(job, r)} Go back and change this day` : ""}`} onClick={() => goBack(i)}>
                  <strong>{i + 1}</strong>
                  {shown ? (
                    <span className="wea-mini" aria-hidden>
                      {job.dials.map((k) => (
                        <Mark key={k} dial={k} step={d[k]} />
                      ))}
                    </span>
                  ) : null}
                  {r && <i aria-hidden>{went(job, r) === "good" ? <Check strokeWidth={4.5} /> : went(job, r) === "bad" ? <X strokeWidth={4.5} /> : null}</i>}
                </button>
              </li>
            );
          })}
        </ol>
        {end === "won" ? (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={onNext}>
              Next: {next}
            </button>
            <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
              All the jobs
            </button>
            <Link href="/lula/little/planet" className="little-btn little-btn-plain">
              See it on my planet
            </Link>
          </div>
        ) : (
          <>
            <div className="wea-dials" data-off={!!now || !!end || watching}>
              {job.dials.map((k) => (
                <div key={k} role="group" aria-label={DIALS[k].name}>
                  <p aria-hidden>{DIALS[k].name}</p>
                  <div>
                    {DIALS[k].steps.map((name, v) => (
                      <button key={v} type="button" disabled={!!now || !!end || watching} aria-pressed={day[k] === v} aria-label={k === "temp" ? `${DEGREES[v]} degrees, ${name}` : name} onClick={() => set(k, v)}>
                        <Mark dial={k} step={v} />
                        <span aria-hidden>{name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="wea-go" data-ask={!!ask}>
              {end === "missed" ? (
                <p className="wea-back">
                  <ArrowUp className="h-8 w-8" strokeWidth={3.5} aria-hidden /> Tap a day to go back to it
                </p>
              ) : now ? (
                <p className="wea-back">Watch closely…</p>
              ) : watching ? (
                <button type="button" className="little-btn little-btn-gold" onClick={() => start(null, true)}>
                  Watch the week
                </button>
              ) : ask ? (
                <>
                  <p>{ask.q(world)}</p>
                  <div>
                    {ask.pick.map(([g, name]) => {
                      const I = { up: ArrowUp, same: ArrowRight, down: ArrowDown, yes: Check, no: X }[g];
                      return (
                        <button key={g} type="button" className="little-btn little-btn-gold" onClick={() => start(g)}>
                          <I className="h-6 w-6" strokeWidth={3.5} aria-hidden /> {name}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <button type="button" className="little-btn little-btn-gold" onClick={() => start(null, !!job.plan)}>
                  {job.plan ? "Try the week again" : `Start day ${at + 1}`}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const words = (job: Job, d: Day) => job.dials.map((k) => (k === "temp" ? `${DEGREES[d.temp]} degrees` : `${DIALS[k].name}: ${DIALS[k].steps[d[k]].toLowerCase()}`)).join(", ");
/** Did that day help? */
function went(job: Job, { before: b, after: a, grew }: Result): "good" | "bad" | "so" {
  if (stuck(a)) return "bad";
  if (job.plant && b.seeds !== a.seeds) return "good";
  if (grew) return grew === "ok" ? "good" : "bad";
  if (job.goal.kites) return a.kites > b.kites ? "good" : "bad";
  if (job.goal.snow) return a.snow > b.snow ? "good" : "bad";
  if (job.goal.melt) return a.snow < b.snow ? "good" : "bad";
  return "so";
}
function sky(job: Job, d: Day): string {
  const light = job.dials.includes("cloud") ? 3 - d.cloud : job.dials.includes("sun") ? d.sun : 3 - d.rain;
  return d.temp === 0 ? "cold" : light < 1 ? "gray" : light < 2 ? "dim" : d.temp === 4 || (job.dials.includes("sun") && d.sun === 3) ? "hot" : "clear";
}

/** How it's going, in numbers and little boxes. */
function Meter({ job, world: w }: { job: Job; world: World }) {
  const { goal } = job;
  const low = goal.pond?.[0];
  const top = goal.pond?.[1] ?? goal.bank;
  const bar = (name: string, n: number, of: number, mark: (i: number) => string | undefined) => (
    <div className="wea-bar" role="img" aria-label={`${name}: ${n} out of ${of}`}>
      <span>
        {name} <strong>{n}</strong>
      </span>
      <span className="wea-cells">
        {Array.from({ length: of }, (_, i) => (
          <i key={i} data-on={i < n} data-is={mark(i + 1)}>
            {i + 1}
          </i>
        ))}
      </span>
    </div>
  );
  return (
    <div className="wea-meter">
      {top !== undefined && bar("Pond", w.pond, Math.max(top + 1, Math.min(12, w.pond)), (i) => (i > top ? "flood" : low && i >= low ? "goal" : undefined))}
      {goal.melt && bar("Snow", w.snow, job.start.snow, () => "snow")}
      {goal.snow && bar("Snow", w.snow, Math.max(goal.snow, w.snow), (i) => (i === goal.snow ? "goal" : "snow"))}
      {job.plant && (job.plant !== "wild" || w.seeds === "meadow") && bar("Growing", w.grow, goal.grow!, (i) => (i === goal.grow ? "goal" : "grow"))}
      {goal.kites && bar("Kite days", Math.min(w.kites, goal.kites), goal.kites, () => "goal")}
      {goal.dry && bar("Wet clothes", w.wash, job.start.wash, () => undefined)}
    </div>
  );
}
