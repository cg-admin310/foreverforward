"use client";

// The LULA Outpost: an open world, ten repair jobs, and the robots that get in the way.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Megaphone, MessageCircle, Shield, Users, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { PHRASES, playerName } from "@/lib/lula/catalog";
import { DRONE_COLORS, DRONE_GLOWS, droneName } from "@/lib/lula/drone";
import { bucket } from "@/lib/lula/buckets";
import { rng } from "@/lib/lula/math";
import { botsFor, SHIELD, type Bot } from "@/lib/lula/outpost/bots";
import { FINDS } from "@/lib/lula/outpost/finds";
import { job as findJob, JOBS, rankOf, type Job, type JobId } from "@/lib/lula/outpost/jobs";
import { jobSpot, LAND, move, PLANET, site } from "@/lib/lula/outpost/world";
import { award, doneOnce, finishJob, useLula } from "@/lib/lula/progress";
import { useRoom, type CrewJob } from "@/lib/lula/room";
import { jobsDone } from "@/lib/lula/save";
import { sfx } from "@/lib/lula/sound";
import type { Meet } from "@/lib/lula/family";
import { useVoice } from "@/lib/lula/voice";
import { Closet } from "@/components/lula/center/closet";
import { JetButtons, lookAround, newControls, Stick, useJet, useKeys } from "@/components/lula/center/controls";
import { FriendsPanel, Phrases, TalkButton, useRoomCode, Waiting } from "@/components/lula/center/friends";
import { CallCard, CallPanel } from "@/components/lula/center/calls";
import { beside, useCalls } from "@/lib/lula/calls";
import { usePals, useWhoIsHere } from "@/lib/lula/pals";
import { Panel } from "@/components/lula/center/panel";
import { Bench } from "./bench";
import { Briefing } from "./briefing";
import { JobBoard } from "./job-board";
import type { Fight, Near, Ride } from "./scene";

const OutpostScene = dynamic(() => import("./scene").then((m) => m.OutpostScene), {
  ssr: false,
  loading: () => <p className="flex h-full items-end justify-center pb-10 text-lg font-semibold">Landing on {PLANET}…</p>,
});

interface Mission {
  job: Job;
  seed: number;
  at: number;
  bots: Bot[];
  steps: number;
  /** Friends were in the room when it started. */
  crew: boolean;
}
interface Result {
  job: Job;
  points: number;
  first: boolean;
  rank: string | null;
  opened: string[];
}

export function Outpost({ meet, canTalk, high }: { high: boolean; meet: Meet; canTalk: boolean }) {
  const save = useLula();
  const router = useRouter();
  const [entered, setEntered] = useState(false);
  const [near, setNear] = useState<Near>(null);
  const [panel, setPanel] = useState<"jobs" | "closet" | "friends" | "call" | "say" | "find" | null>(null);
  const [brief, setBrief] = useState<{ job: Job; join: CrewJob | null } | null>(null);
  const [mission, setMission] = useState<Mission | null>(null);
  const [calm, setCalm] = useState<boolean[]>([]);
  const [shield, setShield] = useState(SHIELD);
  const [fighting, setFighting] = useState(false);
  const [step, setStep] = useState(0);
  const [bench, setBench] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [offer, setOffer] = useState<{ from: string; job: CrewJob } | null>(null);
  const [lines, setLines] = useState<Record<string, string>>({});
  const [code, setCode] = useRoomCode();
  const pals = usePals(meet === "ok", code);
  const voice = useVoice(code, "", pals.talkers, pals.canTalk);
  const controls = useRef<Ride>({ ...newControls(), zap: false });
  const jet = useJet(controls);
  const setJet = jet.set;
  const fight = useRef<Fight | null>(null);
  const compass = useRef<HTMLDivElement>(null);
  const paid = useRef(new Set<number>());
  const over = useRef<(s: string) => void>(() => {});

  const bubble = useCallback((id: string, k: number) => {
    setLines((l) => ({ ...l, [id]: PHRASES[k] }));
    setTimeout(() => setLines((l) => Object.fromEntries(Object.entries(l).filter(([key, v]) => key !== id || v !== PHRASES[k]))), 4000);
  }, []);

  const finish = useCallback(
    (m: Mission) => {
      if (paid.current.has(m.seed)) return;
      paid.current.add(m.seed);
      const before = jobsDone(save);
      const first = !save.jobs[m.job.id];
      const points = first ? m.job.points : Math.round(m.job.points * 0.4);
      const now = before + (first ? 1 : 0);
      finishJob(m.job.id);
      award(m.job.bucket, points, { title: m.job.name, skill: "Repair" });
      const parts = [...DRONE_COLORS, ...DRONE_GLOWS].filter((p) => p.needs > before && p.needs <= now).map((p) => p.name);
      const jobs = JOBS.filter((j) => j.needs > before && j.needs <= now).map((j) => j.name);
      sfx.win();
      setResult({ job: m.job, points, first, rank: rankOf(now).name !== rankOf(before).name ? rankOf(now).name : null, opened: [...jobs.map((n) => `Job: ${n}`), ...parts.map((n) => `SOLO color: ${n}`)] });
      setBench(false);
      setMission(null);
      setFighting(false);
      fight.current = null;
    },
    [save]
  );

  const room = useRoom(code, "outpost", LAND, { name: save.name, look: save.look, drone: save.drone, handle: pals.me, blocked: pals.blocked, mates: pals.mates }, {
    say: bubble,
    nudge: pals.poke,
    race: () => {},
    job: (from, j) => !paid.current.has(j.seed) && mission?.seed !== j.seed && setOffer({ from, job: j }),
    step: (seed, n) => {
      // They finished before you got through the briefing.
      if (brief?.join?.seed === seed && n >= brief.job.make(rng(seed)).steps.length) {
        paid.current.add(seed);
        setBrief(null);
        over.current("They just finished that job. Catch the next one.");
        return;
      }
      if (!mission || mission.seed !== seed) return;
      // Somebody's on it with you now.
      if (!mission.crew) setMission({ ...mission, crew: true });
      if (n >= mission.steps) finish(mission);
      else setStep((s) => Math.max(s, n));
    },
    hit: (seed, b, left) => {
      const f = fight.current;
      if (!mission || mission.seed !== seed || !f || f.left[b] === undefined || left >= f.left[b]) return;
      f.left[b] = left;
      if (left === 0) setCalm((c) => c.map((x, i) => x || i === b));
    },
  });
  useWhoIsHere(pals.poke, room.everyone);
  const myJob = useMemo<CrewJob | null>(() => mission && { job: mission.job.id, seed: mission.seed, at: mission.at }, [mission]);
  const calls = useCalls({
    pals,
    room,
    code,
    setCode,
    here: "outpost",
    busy: bench,
    job: myJob,
    travel: () => false,
    arrive: (at, join) => {
      const on = join && findJob(join.job);
      setEntered(true);
      setPanel(null);
      setResult(null);
      setOffer(null);
      setBench(false);
      if (join?.seed !== mission?.seed) {
        setMission(null);
        setCalm([]);
        fight.current = null;
      }
      if (on && mission?.seed !== join.seed && !paid.current.has(join.seed)) setBrief({ job: on, join });
      if (at) {
        setJet(!!at.fly);
        controls.current.jump = beside(at, move);
      } else if (on) {
        const s = jobSpot(on.id);
        controls.current.jump = { x: s.x - Math.sin(s.face) * 3, z: s.z - Math.cos(s.face) * 3, face: s.face, glow: true };
      }
      sfx.right();
    },
  });
  const { tell } = calls;
  useEffect(() => void (over.current = tell), [tell]);
  const hasMates = pals.list.some((p) => p.kind === "friends");
  const together = room.status === "in" && room.friends.length > 0;

  // Someone who joins late, or misses a message, catches up within a few seconds.
  const { step: sendStep, hit: sendHit, status } = room;
  useEffect(() => {
    if (!mission || status !== "in") return;
    const id = setInterval(() => {
      if (step > 0) sendStep(mission.seed, step);
      fight.current?.left.forEach((h, i) => h < mission.bots[i].hp && sendHit(mission.seed, i, h));
    }, 3000);
    return () => clearInterval(id);
  }, [mission, status, step, sendStep, sendHit]);

  function begin(job: Job, join: CrewJob | null) {
    const seed = join?.seed ?? Math.floor(Math.random() * 2 ** 31);
    // Friends' clocks can be off by a little. Never start in the future.
    const at = Math.min(join?.at ?? Date.now(), Date.now());
    const bots = botsFor(job, seed);
    fight.current = { id: job.id, at, bots, left: bots.map((b) => b.hp), shield: SHIELD, downTill: 0 };
    setCalm(bots.map(() => false));
    setShield(SHIELD);
    setStep(0);
    setMission({ job, seed, at, bots, steps: job.make(rng(seed)).steps.length, crew: !!join || together });
    setBrief(null);
    setOffer(null);
    setPanel(null);
    setJet(true);
    if (join) sendStep(seed, 0);
    if (!join && together) room.job({ job: job.id, seed, at });
  }

  const clear = mission !== null && calm.length > 0 && calm.every(Boolean);
  const frozen = !entered || calls.going !== null || panel !== null || brief !== null || bench || result !== null;
  const find = near?.startsWith("find:") ? FINDS.find((f) => near === `find:${f.id}`) : undefined;
  const act = useCallback(() => {
    if (near === "board") setPanel("jobs");
    else if (near === "center") router.push("/lula/center");
    else if (near === "job" && clear) {
      setJet(false);
      setBench(true);
    } else if (near?.startsWith("find:")) setPanel("find");
  }, [near, clear, router, setJet]);
  useKeys(controls, frozen, act, (k, down) => {
    if (k === "f") {
      controls.current.zap = down;
      return true;
    }
    return jet.key(k, down);
  });
  useEffect(() => {
    if (frozen) [controls.current.zap, controls.current.lift] = [false, 0];
  }, [frozen]);

  const onHit = useCallback(
    (b: number, left: number) => {
      if (mission) sendHit(mission.seed, b, left);
      if (left === 0) setCalm((c) => c.map((x, i) => x || i === b));
    },
    [mission, sendHit]
  );
  const target = useMemo(() => (mission ? jobSpot(mission.job.id) : null), [mission]);
  const left = calm.filter((c) => !c).length;
  const verb = near === "board" ? "See the jobs" : near === "center" ? "Go in" : near === "job" ? (clear ? "Start the repair" : null) : find ? "Take a look" : null;
  const chip = "min-h-11 rounded-xl bg-[var(--deep)] px-3.5 text-sm font-bold hover:bg-[var(--panel)]";

  return (
    <div className="relative h-[calc(100dvh-8rem)] min-h-[30rem] select-none overflow-hidden bg-[#7FC4C4] md:h-[calc(100dvh-4rem)]">
      <h1 className="sr-only">The Center: fix-it jobs in the valley</h1>
      <div className="absolute inset-0 touch-none" onPointerDown={(e) => panel !== "closet" && lookAround(e, controls)}>
        <OutpostScene
          look={save.look}
          drone={save.drone}
          controls={controls}
          frozen={frozen}
          mirror={panel === "closet"}
          friends={room.friends}
          poses={room.poses}
          lines={lines}
          mates={pals.mates}
          target={target}
          jobId={mission?.job.id ?? null}
          fightRef={fight}
          bots={mission?.bots ?? NONE}
          run={mission?.seed ?? 0}
          calm={calm}
          seen={save.done}
          compass={compass}
          onNear={setNear}
          onMove={room.move}
          onHit={onHit}
          onShield={setShield}
          onFight={setFighting}
          onLand={() => setJet(false)}
          paused={bench}
        />
      </div>

      <div aria-hidden className={cn("pointer-events-none absolute inset-0 z-[35] bg-[var(--deep)] transition-opacity duration-200", calls.going ? "opacity-100" : "opacity-0")} />
      {!entered && !calls.going && (
        <div className="tessel-intro absolute inset-0 z-30 flex flex-col items-center overflow-y-auto px-5 py-6 text-center" data-school={high ? "high" : "middle"}>
          <p className="mb-3 mt-auto font-bold tracking-wider text-[var(--gold)]">{high ? "HIGH SCHOOL" : "MIDDLE SCHOOL"} · AFTER THE LAST TRAM</p>
          <p className="lula-shout text-5xl sm:text-7xl">Out in the valley</p>
          <p className="mt-4 max-w-lg text-lg font-medium leading-relaxed">
            {high ? "The greenhouses need power after sunset." : "The last tram just pulled in."} Keep the Center on {PLANET} running with your SOLO, <strong className="text-[var(--gold)]">{droneName(save.drone)}</strong>.
          </p>
          <p className="mt-3 max-w-lg text-[15px] [@media(pointer:coarse)]:hidden">Arrow keys or WASD to move, drag to look. Space takes off and climbs, Shift comes down. F to pulse, E to use things.</p>
          <p className="mt-3 hidden max-w-lg text-[15px] [@media(pointer:coarse)]:block">Left thumb moves you. Drag anywhere else to look around. The buttons on the right fly, pulse and use things.</p>
          <div className="mb-auto mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" className="lula-btn text-lg" onClick={() => setEntered(true)} autoFocus>
              Step outside, {playerName(save.name).split(" ")[1]}
            </button>
            <button type="button" className="lula-btn lula-btn-quiet text-lg" onClick={() => (setEntered(true), setPanel("closet"))}>
              Set up your look first
            </button>
          </div>
        </div>
      )}

      {entered && !result && (
        <>
          {panel === null && brief === null && (
            <>
              <div className="absolute left-3 top-3 z-10 max-w-[52%] space-y-2 sm:max-w-[60%]">
                {mission ? (
                  <div className="rounded-xl bg-[var(--deep)] p-3 pr-4">
                    <p className="font-extrabold leading-tight">{mission.job.name}</p>
                    <div ref={compass} className="mt-1.5 flex items-center gap-2 text-lg font-bold text-[var(--gold)]">
                      <ArrowUp className="h-6 w-6" aria-hidden />
                      <span className="whitespace-nowrap tabular-nums" />
                      <span className="text-sm text-[var(--soft)]">{site(mission.job.id).name}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold" aria-live="polite">
                      {clear ? "All clear. Get to the bench." : `${left} robot${left === 1 ? "" : "s"} to reset`}
                    </p>
                    <div className="mt-1 flex gap-4 text-sm font-semibold">
                      <button
                        type="button"
                        className="min-h-9 underline underline-offset-4"
                        onClick={() => {
                          const s = jobSpot(mission.job.id);
                          controls.current.jump = { x: s.x - Math.sin(s.face) * (clear ? 3 : 20), z: s.z - Math.cos(s.face) * (clear ? 3 : 20), face: s.face };
                        }}
                      >
                        Skip the ride
                      </button>
                      <button type="button" className="min-h-9 text-[var(--soft)] underline underline-offset-4" onClick={() => (setMission(null), setCalm([]), (fight.current = null))}>
                        Drop it
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className={cn(chip, "bg-[var(--gold)] text-[var(--ink)] hover:bg-[#FFD562]")} onClick={() => setPanel("jobs")}>
                      Jobs
                    </button>
                    <button type="button" className={chip} onClick={() => setPanel("closet")}>
                      Your look
                    </button>
                    <Link href="/lula/center" className={cn(chip, "inline-flex items-center")}>
                      The Center
                    </Link>
                  </div>
                )}
              </div>
              <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5">
                <div className="flex flex-col-reverse items-end gap-1.5 sm:flex-row">
                  {room.status === "in" && (
                    <button type="button" className={cn(chip, "inline-flex items-center gap-2")} onClick={() => setPanel("say")}>
                      <MessageCircle className="h-5 w-5" aria-hidden /> Say
                    </button>
                  )}
                  <button type="button" className={cn(chip, "inline-flex items-center gap-2")} onClick={() => setPanel("friends")}>
                    <Users className="h-5 w-5" aria-hidden />
                    {room.status === "in" ? `${room.everyone.length + 1} here` : "Friends"} <Waiting n={pals.waiting} />
                  </button>
                </div>
                {hasMates && (
                  <button type="button" className={cn(chip, "inline-flex items-center gap-2")} aria-label="Call friends over" onClick={() => setPanel("call")}>
                    <Megaphone className="h-5 w-5" aria-hidden /> Call<span className="-ml-1 hidden sm:inline">friends over</span>
                  </button>
                )}
                <TalkButton voice={voice} />
              </div>
              {fighting && (
                <div className="absolute left-1/2 top-24 z-10 -translate-x-1/2 rounded-xl bg-[var(--deep)] px-4 py-2 sm:top-3" role="status">
                  {shield > 0 ? (
                    <span className="flex items-center gap-1.5" aria-label={`Shield ${shield} of ${SHIELD}`}>
                      {Array.from({ length: SHIELD }, (_, i) => (
                        <Shield key={i} className={cn("h-6 w-6", i < shield ? "fill-[#5CF2D6] text-[#5CF2D6]" : "text-[var(--line)]")} aria-hidden />
                      ))}
                    </span>
                  ) : (
                    <span className="font-bold">{droneName(save.drone)} is fixing your shield…</span>
                  )}
                </div>
              )}
              <Stick controlsRef={controls} />
              <div className="absolute bottom-5 right-5 z-10 flex items-end gap-3">
                <JetButtons controls={controls} jet={jet} />
                {mission && !clear && (
                  <button
                    type="button"
                    aria-label="Pulse. Hold to keep pulsing"
                    className="flex h-24 w-24 touch-none flex-col items-center justify-center rounded-full bg-[#FF6B4A] text-lg font-extrabold text-[var(--ink)] active:scale-95"
                    onPointerDown={() => void (controls.current.zap = true)}
                    onPointerUp={() => void (controls.current.zap = false)}
                    onPointerLeave={() => void (controls.current.zap = false)}
                    onPointerCancel={() => void (controls.current.zap = false)}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <Zap className="h-8 w-8" aria-hidden />
                    Pulse
                  </button>
                )}
              </div>
              {verb && (
                <button type="button" className="lula-btn absolute bottom-40 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-lg sm:bottom-8" onClick={act}>
                  {verb}
                  <kbd className="hidden rounded-md bg-[#0F1E45]/15 px-2 text-sm [@media(pointer:fine)]:inline">E</kbd>
                </button>
              )}
            </>
          )}
          {panel === "jobs" && <JobBoard current={mission?.job.id ?? null} onClose={() => setPanel(null)} onPick={(id: JobId) => (setPanel(null), setBrief({ job: findJob(id)!, join: null }))} />}
          {brief && <Briefing key={brief.job.id} job={brief.job} crew={together ? room.friends.length : 0} onClose={() => setBrief(null)} onGo={() => begin(brief.job, brief.join)} />}
          {panel === "closet" && (
            <Panel title="Your look" onClose={() => setPanel(null)}>
              <Closet />
            </Panel>
          )}
          {panel === "say" && (
            <Panel title="Say something" onClose={() => setPanel(null)}>
              <Phrases onPick={(k) => (room.say(k), bubble("me", k), setPanel(null))} />
            </Panel>
          )}
          {panel === "call" && (
            <Panel title="Call friends over" onClose={() => setPanel(null)}>
              <CallPanel calls={calls} pals={pals} friends={room.friends} here="outpost" job={mission?.job.name} />
            </Panel>
          )}
          {panel === "friends" && (
            <Panel title="Friends" onClose={() => setPanel(null)}>
              <FriendsPanel meet={meet} canTalk={canTalk} code={code} setCode={setCode} status={room.status} friends={room.everyone} here="outpost" voice={voice} pals={pals} nudge={room.nudge} />
            </Panel>
          )}
          {panel === "find" && find && (
            <Panel title={find.name} onClose={() => setPanel(null)}>
              <p className="text-lg leading-relaxed">{find.text}</p>
              <button type="button" className="lula-btn mt-6" onClick={() => (doneOnce(`f:${find.id}`) && award("science", 10, { title: find.name, skill: "Discovery" }), setPanel(null))}>
                Log it, +10
              </button>
              <p className="mt-5 text-sm text-[var(--soft)]">
                You&apos;ve logged {FINDS.filter((f) => save.done.includes(`f:${f.id}`)).length} of {FINDS.length}. Look for teal lights.
              </p>
            </Panel>
          )}
        </>
      )}

      {!bench && <CallCard calls={calls} cost={mission ? `You'd leave your job: ${mission.job.name}.` : undefined} />}
      {offer && !bench && !mission && !calls.incoming && !calls.going && (
        <div role="status" className="fixed inset-x-4 top-20 z-[60] mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 text-[var(--ink)]">
          <p className="text-lg font-bold leading-snug">
            {offer.from} took a job: {findJob(offer.job.job)!.name}
          </p>
          <div className="flex gap-2">
            <button type="button" className="lula-btn" onClick={() => (setPanel(null), setResult(null), setEntered(true), setBrief({ job: findJob(offer.job.job)!, join: offer.job }), setOffer(null))}>
              Join in
            </button>
            <button type="button" className="min-h-12 px-3 font-bold underline underline-offset-4" onClick={() => setOffer(null)}>
              Not now
            </button>
          </div>
        </div>
      )}

      {bench && mission && (
        <Bench
          job={mission.job}
          seed={mission.seed}
          step={step}
          crew={mission.crew ? room.friends.length : 0}
          drone={save.drone}
          onStep={(n) => (setStep((s) => Math.max(s, n)), sendStep(mission.seed, n))}
          onDone={() => (sendStep(mission.seed, mission.steps), finish(mission))}
          onQuit={() => setBench(false)}
          onCall={hasMates ? () => (setBench(false), setPanel("call")) : undefined}
        />
      )}

      {result && (
        <div className="absolute inset-0 z-30 overflow-y-auto bg-[#0A1533]/85 px-5 py-8">
          <div className="mx-auto flex min-h-full max-w-xl flex-col items-center justify-center text-center" aria-live="polite">
            <p className="lula-pop lula-shout text-6xl sm:text-8xl" style={{ color: bucket(result.job.bucket).color }}>
              +{result.points}
            </p>
            <p className="mt-2 text-xl font-bold">
              in {bucket(result.job.bucket).name}, and points to spend
            </p>
            <p className="mt-5 text-2xl font-extrabold">{result.job.thanks}</p>
            {result.rank && <p className="lula-shout mt-4 rounded-xl bg-[var(--gold)] px-5 py-2.5 text-2xl text-[var(--ink)]">You made {result.rank}</p>}
            {result.opened.length > 0 && (
              <ul className="mt-5 flex flex-wrap justify-center gap-2">
                {result.opened.map((o) => (
                  <li key={o} className="rounded-lg bg-[var(--panel)] px-3 py-1.5 font-semibold">
                    {o}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 rounded-xl bg-white p-4 text-left leading-relaxed text-[var(--ink)]">
              <strong>In real life:</strong> {result.job.real}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button type="button" className="lula-btn" onClick={() => (setResult(null), setPanel("jobs"))} autoFocus>
                Next job
              </button>
              <button type="button" className="lula-btn lula-btn-quiet" onClick={() => setResult(null)}>
                Keep exploring
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
const NONE: Bot[] = [];
