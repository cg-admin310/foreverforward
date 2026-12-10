"use client";

// Go Live: stream a tournament without dropping frames. Three parts of one
// event day, each ticked by a result (the stream held, with a clear picture,
// for 8 seconds of zero dropped frames), never by a button press:
// 1. Before doors: fit the bitrate inside a 10 Mbps upload with room to spare.
// 2. Crowd's in: the Wi-Fi gets crowded mid-stream; fix it without ending it.
// 3. Shaky line: packets get lost; pick the protocol that recovers and the
//    shortest buffer that holds.
// "Prove it" is the crowd and the shaky line at once, one try. In a challenge
// (config.challenge) each round is three venues, each needing the best clear
// picture its connection can carry.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Cable, Minus, Plus, Radio, RotateCcw, Play, Square, Wifi } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  type SceneNotice,
  type SceneTask,
} from "../shared";
import { ChallengeHud, ChallengePanel, useChallenge } from "../challenge";
import type { SceneProps } from "../theme";
import { COPY, SHARE, mbps, ms, orList, picture, secs } from "./copy";
import {
  BITRATES,
  BUFFERS,
  HEADROOM,
  NEED,
  NETS,
  RESOLUTIONS,
  FRAME_RATES,
  RUN_SECONDS,
  START,
  TICK,
  bestNeed,
  check,
  drawVenues,
  dropsAt,
  judgeVenue,
  neededBuffer,
  picturesFor,
  problemOf,
  rtmpCap,
  shortestBuffer,
  wave,
  type ChallengeMiss,
  type Check,
  type Net,
  type PhaseId,
  type Settings,
  type SourceId,
} from "./model";
import { GoLiveFlat, Meters, SettingsPanel } from "./view-flat";

const GoLive3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

/** What "Show me" is pointing at. */
export type Point = "guess" | "live" | "bitrate" | "picture" | "cable" | "protocol" | "buffer" | "phase" | null;

export interface GoLiveViewProps {
  settings: Settings;
  net: Net;
  check: Check;
  live: boolean;
  /** Frames dropped this run, and in the last step. */
  dropped: number;
  dropping: boolean;
  /** The stream's connection dropped (the stream PC changed network) and is coming back. */
  reconnecting: boolean;
  /** Seconds held so far with zero dropped frames. */
  held: number;
  /** How deep the upload's dip is right now, 0 to 1. */
  dip: number;
  phase: PhaseId;
  challenge: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  /** Why settings, the Go live key or a cable can't be used right now (null when they can). */
  locks: {
    settings: string | null;
    picture: string | null;
    /** Protocol (and so the server address) and SRT's buffer: set before going live. */
    server: string | null;
    live: string | null;
    cable: string | null;
    buffer: string | null;
  };
  pointAt: Point;
  onSet: (patch: Partial<Settings>) => void;
  onStepBitrate: (dir: 1 | -1) => void;
  onStepBuffer: (dir: 1 | -1) => void;
  onToggleLink: () => void;
  onToggleProtocol: () => void;
  onLive: () => void;
  onSource: (id: SourceId) => void;
  onViewers: () => void;
  /** Show a heads-up on the stage. */
  onSay: (text: string) => void;
}

interface Sim {
  /** Seconds since the page opened, for the upload's dips. */
  t: number;
  dropped: number;
  /** Steps in a row with zero drops. */
  clean: number;
  last: number;
  /** This run has been judged (held for RUN_SECONDS). */
  judged: boolean;
  /** Steps left while the stream reconnects after a change of network: every frame is lost. */
  reconnect: number;
}

const RUN_STEPS = RUN_SECONDS / TICK;
/** A change of network while live drops the connection for this many steps (2.5 s). */
const RECONNECT_STEPS = 5;
const PREDICT_OPTIONS = [...COPY.predict.options];
const ORDER: Exclude<PhaseId, "final">[] = ["calm", "busy", "shaky"];
const TASK_OF: Record<Exclude<PhaseId, "final">, "fit" | "busy" | "shaky"> = { calm: "fit", busy: "busy", shaky: "shaky" };
/** Where every challenge venue starts: the crew's usual settings. */
const CHALLENGE_START: Settings = { res: "1080p", fps: 60, bitrate: 6, link: "wifi", protocol: "rtmp", buffer: 120 };

const step = <T,>(list: T[], value: T, dir: 1 | -1): T => {
  const i = list.indexOf(value);
  return list[Math.min(list.length - 1, Math.max(0, (i < 0 ? 0 : i) + dir))];
};

/** The biggest pictures a bitrate keeps clear, in words: "720p at 60 or 1080p at 30". */
function clearAt(bitrate: number): string {
  const needs = RESOLUTIONS.flatMap((r) => FRAME_RATES.map((f) => NEED[r][f])).filter((n) => n <= bitrate + 1e-6);
  if (!needs.length) return picture("480p", 30);
  return orList(picturesFor(Math.max(...needs)).map((p) => picture(p.res, p.fps)));
}

/** One plain sentence on what's wrong. While live, the picture can't change, so that's said too. */
function reason(miss: ChallengeMiss, s: Settings, net: Net, c: Check, live = false): string {
  const N = COPY.notices;
  switch (miss) {
    case "rtmpLoss":
      return (live ? N.rtmpLossLive : N.rtmpLoss)(mbps(rtmpCap(net)));
    case "over":
      return N.over(mbps(s.bitrate), mbps(c.upload), s.link);
    case "tight":
      return N.tight(mbps(s.bitrate), mbps(c.upload));
    case "bufferShort":
      return (live ? N.bufferShortLive : N.bufferShort)(ms(s.buffer), `${net.rtt} ms`);
    case "blocky":
      return (live ? N.blockyLive : N.blocky)(mbps(s.bitrate), picture(s.res, s.fps), mbps(c.need));
    case "noRoom":
      return N.noRoom(mbps(c.spare));
    case "notBest":
      return COPY.challenge.notBest(orList(picturesFor(bestNeed(net)).map((p) => picture(p.res, p.fps))));
    case "slowBuffer":
      return COPY.challenge.slowBuffer;
  }
}

export default function GoLiveScene({ brand, palette, config, onEvent }: SceneProps) {
  const isChallenge = config?.challenge === true;
  const { view, setView, support } = useSceneView();
  const challenge = useChallenge(onEvent);

  const [phase, setPhase] = useState<PhaseId>("calm");
  const [settings, setSettings] = useState<Settings>(isChallenge ? CHALLENGE_START : START.calm);
  const [live, setLive] = useState(false);
  // The first time live, at the crew's 10 Mbps: the guess's answer. Settings unlock after it.
  const [everLive, setEverLive] = useState(false);
  const [sim, setSim] = useState<Sim>({ t: 0, dropped: 0, clean: 0, last: 0, judged: false, reconnect: 0 });
  const [guess, setGuess] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  // "I know this. Prove it": the crowd and the shaky line at once, one go-live.
  const [proving, setProving] = useState(false);
  const [proved, setProved] = useState(false);
  // Parts 2 and 3: the stream was ended and started again.
  const [restarted, setRestarted] = useState(false);
  // The stream PC changed network while live, so the stream dropped and reconnected.
  const [reconnected, setReconnected] = useState(false);
  const [venueIdx, setVenueIdx] = useState(0);
  const [pointAt, setPointAt] = useState<Point>(null);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const said = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => {
    said.current += 1;
    setNotice({ id: said.current, tone, text });
  };

  const venues = drawVenues(Math.max(1, challenge.round));
  const venue = venues[Math.min(venueIdx, venues.length - 1)];
  const net: Net = isChallenge ? venue : NETS[phase];
  const c = check(settings, net);
  const running = isChallenge && challenge.phase === "running";

  const mark = (id: "fit" | "busy" | "shaky", proof: string) => {
    if (done[id] !== undefined) return;
    setDone((d) => ({ ...d, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  const freshRun = (reconnect = 0) => setSim((s) => ({ t: s.t, dropped: 0, clean: 0, last: 0, judged: false, reconnect }));

  /* Locks: what can't be pressed yet, and why --------------------------------- */

  const settingsLock = isChallenge
    ? running
      ? null
      : COPY.challenge.start
    : proving && live
      ? COPY.locked.fixLive
      : phase === "calm" && !everLive
        ? COPY.locked.liveFirst
        : null;
  // Also as in the streaming software: the server (and with it RTMP or SRT, and SRT's buffer) is set before going live.
  const serverLock = settingsLock ?? (live ? COPY.locked.endToChangeServer : null);
  const locks: GoLiveViewProps["locks"] = {
    settings: settingsLock,
    // As in the streaming software: bitrate can drop while live; the picture's size and frame rate can't.
    picture: settingsLock ?? (live ? COPY.locked.endToChange : null),
    live: isChallenge
      ? null
      : phase === "calm" && !everLive && !guess
        ? COPY.locked.guessFirst
        : live && proving
          ? COPY.locked.fixLive
          : null,
    cable: net.cable === null ? COPY.locked.noCable : null,
    server: serverLock,
    buffer: serverLock ?? (settings.protocol === "rtmp" ? COPY.locked.srtOnly : null),
  };

  /* Every change goes through here ------------------------------------------- */

  const apply = (patch: Partial<Settings>) => {
    if (locks.settings) {
      say("info", locks.settings);
      return;
    }
    if ((patch.res !== undefined || patch.fps !== undefined) && locks.picture) {
      say("info", live ? COPY.notices.pictureLocked : locks.picture);
      return;
    }
    if ((patch.protocol !== undefined || patch.buffer !== undefined) && locks.server) {
      say("info", live ? COPY.notices.serverLocked : locks.server);
      return;
    }
    if (patch.link === "cable" && locks.cable) {
      say("info", locks.cable);
      return;
    }
    const next = { ...settings, ...patch };
    // A new network under a live stream isn't seamless: the connection drops and the app reconnects.
    const moved = live && !isChallenge && patch.link !== undefined && patch.link !== settings.link;
    setSettings(next);
    setPointAt(null);
    freshRun(moved ? RECONNECT_STEPS : 0);
    if (moved) setReconnected(true);
    if (!live || isChallenge) return;
    const before = problemOf(settings, net);
    const after = problemOf(next, net);
    // Room to spare is judged once it has held, so it's said then.
    if (after && after !== "noRoom") say("wrong", reason(after, next, net, check(next, net), true));
    else if (moved) say("info", COPY.notices.reconnect(next.link === "cable" ? "the cable" : "Wi-Fi"));
    else if (before && before !== "noRoom") say("info", COPY.notices.shouldHold);
  };

  const onStepBitrate = (dir: 1 | -1) => apply({ bitrate: step(BITRATES, settings.bitrate, dir) });
  const onStepBuffer = (dir: 1 | -1) => {
    if (locks.buffer) {
      say("info", locks.server ? (live ? COPY.notices.serverLocked : locks.server) : COPY.notices.srtOnly);
      return;
    }
    apply({ buffer: step(BUFFERS, settings.buffer, dir) });
  };
  const onToggleLink = () => apply({ link: settings.link === "wifi" ? "cable" : "wifi" });
  const onToggleProtocol = () => apply({ protocol: settings.protocol === "rtmp" ? "srt" : "rtmp" });

  /* The three parts ------------------------------------------------------------ */

  const enterPhase = (p: PhaseId, announce = true) => {
    setPhase(p);
    setSettings(START[p]);
    setLive(p === "busy" || p === "shaky");
    setProving(p === "final");
    setRestarted(false);
    setReconnected(false);
    setPointAt(null);
    freshRun();
    if (announce) say("info", COPY.notices.phase[p]);
  };

  const startFast = () => {
    enterPhase("final");
    setProved(false);
  };

  /** A run held for RUN_SECONDS with zero dropped frames: what it earns. */
  const judge = () => {
    const pic = picture(settings.res, settings.fps);
    const b = mbps(settings.bitrate);
    if (proving) {
      mark("fit", COPY.proofs.fast.fit(pic, b));
      mark("busy", COPY.proofs.fast.busy(settings.link));
      mark("shaky", COPY.proofs.fast.shaky(ms(settings.buffer)));
      setProving(false);
      setProved(true);
      say("ok", COPY.notices.done.final);
      return;
    }
    if (phase === "final") return;
    const p = problemOf(settings, net, c);
    if (p) {
      say("wrong", reason(p, settings, net, c, true));
      return;
    }
    if (phase === "calm") {
      mark("fit", COPY.proofs.fit(pic, b, mbps(c.spare)));
      say("ok", COPY.notices.done.fit);
    } else if (phase === "busy") {
      mark(
        "busy",
        restarted
          ? COPY.proofs.busyRestart(pic, b)
          : settings.link === "cable" && reconnected
            ? COPY.proofs.busyCable(pic, b, mbps(c.upload))
            : COPY.proofs.busyWifi(pic, b)
      );
      say(
        "ok",
        restarted ? COPY.notices.done.busyRestart : reconnected ? COPY.notices.done.busyCable : COPY.notices.done.busy
      );
    } else if (settings.protocol === "srt" && !c.shortest) {
      say("info", COPY.notices.bufferLong(ms(settings.buffer), secs(c.delayMs)));
    } else if (settings.protocol === "srt") {
      mark("shaky", COPY.proofs.shaky(ms(settings.buffer), secs(c.delayMs)));
      say("ok", COPY.notices.done.shaky);
    }
  };

  // The stream runs in steps of TICK seconds while live.
  const tick = useEffectEvent(() => {
    const t = sim.t + TICK;
    // While reconnecting, nothing gets through: every frame in the step is lost.
    const drops = sim.reconnect > 0 ? settings.fps * TICK : dropsAt(settings, net, t);
    const clean = drops ? 0 : sim.clean + 1;
    const finished = !sim.judged && clean >= RUN_STEPS;
    setSim({
      t,
      dropped: sim.dropped + drops,
      clean,
      last: drops,
      judged: sim.judged || finished,
      reconnect: Math.max(0, sim.reconnect - 1),
    });
    if (finished) judge();
  });
  useEffect(() => {
    if (!live || isChallenge) return;
    const timer = window.setInterval(() => tick(), TICK * 1000);
    return () => window.clearInterval(timer);
  }, [live, isChallenge]);

  const onLive = () => {
    if (isChallenge) return commitVenue();
    if (locks.live) {
      say("info", locks.live === COPY.locked.fixLive ? COPY.notices.phase[phase] : COPY.hints.guess);
      return;
    }
    if (live) {
      setLive(false);
      freshRun();
      if (phase === "busy" || phase === "shaky") {
        setRestarted(true);
        say("info", phase === "busy" ? COPY.notices.endedBusy : COPY.notices.endedShaky);
      }
      return;
    }
    if (proving) {
      // One try: it has to be right before it goes out.
      const p = problemOf(settings, net, c) ?? (c.shortest ? null : "slowBuffer");
      if (p) {
        say("wrong", COPY.notices.fastFail(reason(p, settings, net, c)));
        enterPhase("calm", false);
        return;
      }
    }
    setLive(true);
    freshRun();
    setPointAt(null);
    if (proving) return;
    if (!everLive && phase === "calm") {
      setEverLive(true);
      say("info", COPY.notices.firstLive);
      return;
    }
    const p = problemOf(settings, net, c);
    if (p && p !== "noRoom") say("wrong", reason(p, settings, net, c, true));
    else say("info", COPY.notices.live);
  };

  const onSource = (id: SourceId) => say("info", COPY.notices.sources[id]);
  const onViewers = () => say("info", COPY.notices.viewers);

  /* The challenge ------------------------------------------------------------- */

  const startRound = () => {
    challenge.start();
    setVenueIdx(0);
    setSettings(CHALLENGE_START);
    setPointAt(null);
  };

  const commitVenue = () => {
    if (!running) return;
    const miss = judgeVenue(settings, venue);
    const name = COPY.challenge.venues[venue.id] ?? venue.id;
    if (miss) {
      challenge.wrong();
      say("wrong", reason(miss, settings, venue, c));
      return;
    }
    say("ok", COPY.challenge.passed(name));
    if (venueIdx + 1 >= venues.length) {
      challenge.win();
      return;
    }
    setVenueIdx(venueIdx + 1);
    setSettings(CHALLENGE_START);
  };

  const challengeHint = () => {
    const best = bestNeed(venue);
    const room = Math.max(venue.wifi, venue.cable ?? 0) * HEADROOM;
    const pics = orList(picturesFor(best).map((p) => picture(p.res, p.fps)));
    const srt = venue.loss > 0 ? COPY.challenge.hintSrt(ms(shortestBuffer(venue))) : null;
    say("info", COPY.challenge.hintText(mbps(room), pics, srt));
  };

  /* Tasks, the guess, and what to do next -------------------------------------- */

  const answer = everLive ? COPY.predict.answer : null;
  const predictLine = predictionProof(PREDICT_OPTIONS, guess, answer);
  const proofOf = (id: "fit" | "busy" | "shaky", extra?: string | null) =>
    done[id] === undefined ? undefined : [done[id], extra].filter(Boolean).join(" ");
  const tasks: SceneTask[] = isChallenge
    ? []
    : [
        { id: "fit", label: COPY.tasks.fit, done: done.fit !== undefined, proof: proofOf("fit", predictLine) },
        { id: "busy", label: COPY.tasks.busy, done: done.busy !== undefined, proof: proofOf("busy") },
        { id: "shaky", label: COPY.tasks.shaky, done: done.shaky !== undefined, proof: proofOf("shaky") },
      ];

  const predict =
    isChallenge || proving || (proved && !guess) ? null : (
      <PredictCard
        palette={palette}
        question={COPY.predict.question}
        options={PREDICT_OPTIONS}
        picked={guess}
        onPick={setGuess}
        answer={answer}
        explain={COPY.predict.explain}
        next={COPY.predict.next}
        missed={everLive && !guess}
      />
    );

  const P = COPY.prompts;
  const problem = problemOf(settings, net, c);
  const nextTask = (["fit", "busy", "shaky"] as const).find((id) => done[id] === undefined) ?? null;
  const phaseOfTask = (id: "fit" | "busy" | "shaky"): PhaseId => ORDER.find((p) => TASK_OF[p] === id)!;
  const move = (): [string | null, Point] => {
    if (isChallenge) return [null, null];
    if (proving) return [P.fast, live ? null : "live"];
    if (!nextTask) return [P.done, null];
    const want = phaseOfTask(nextTask);
    if (phase !== want) return [P.next(COPY.phases.names[want]), "phase"];
    if (nextTask === "fit") {
      if (!everLive && !guess) return [P.guess, "guess"];
      if (!live) return [everLive ? P.goLiveAgain : P.goLive, "live"];
    }
    if (nextTask === "busy") {
      if (!live) return problem === "blocky" ? [P.busyRestart, "picture"] : [P.goLiveAgain, "live"];
      if (problem === "blocky") return [P.busyBlocky, settings.link === "wifi" && net.cable ? "cable" : "live"];
    }
    if (nextTask === "shaky") {
      if (live && settings.protocol === "rtmp") return [P.shakyRtmp, "live"];
      if (live && problem === "bufferShort") return [P.shakyShort, "live"];
      if (live && problem === null && !c.shortest) return [P.shakyLong, "live"];
      if (!live && settings.protocol === "rtmp") return [P.shakySet, "protocol"];
      if (!live && problem === "bufferShort") return [P.shakySet, "buffer"];
      if (!live && problem === null && !c.shortest) return [P.shakySet, "buffer"];
      if (!live && problem === null) return [P.goLiveAgain, "live"];
    }
    if (problem === "over" || problem === "tight" || problem === "rtmpLoss") {
      if (nextTask === "busy") return [P.busy, settings.link === "wifi" && net.cable ? "cable" : "bitrate"];
      return [P.lower, "bitrate"];
    }
    if (problem === "blocky") return live ? [P.pictureLive, "picture"] : [P.picture, "picture"];
    if (problem === "noRoom") return [P.room, "bitrate"];
    if (nextTask === "shaky" && !c.shortest) return [P.shakyLong, "buffer"];
    return [P.hold, null];
  };
  const [prompt, point] = move();

  const showHint = () => {
    const H = COPY.hints;
    switch (point) {
      case "guess":
        return say("info", H.guess);
      case "live":
        setPointAt("live");
        return say("info", live && phase === "shaky" ? H.endFirst[view] : H.live[view]);
      case "bitrate":
        setPointAt("bitrate");
        return say("info", H.bitrate(mbps(c.upload), mbps(c.upload * HEADROOM)));
      case "picture":
        setPointAt("picture");
        return say("info", (live ? H.pictureLive : H.picture)(mbps(settings.bitrate), clearAt(settings.bitrate)));
      case "cable":
        setPointAt("cable");
        return say("info", H.cable[view](mbps(net.cable ?? 0)));
      case "protocol":
        setPointAt("protocol");
        return say("info", live ? H.endFirst[view] : H.protocol[view]);
      case "buffer":
        setPointAt("buffer");
        if (live) return say("info", H.endFirst[view]);
        return say("info", c.recovers ? H.shorter : H.buffer(ms(neededBuffer(net)), `${net.rtt} ms`));
      case "phase":
        setPointAt("phase");
        return say("info", prompt ?? H.explore);
      default:
        return say("info", H.explore);
    }
  };

  /* The toolbar: the three parts of the day ------------------------------------ */

  const nextPhase = nextTask ? phaseOfTask(nextTask) : null;
  const toolbar = isChallenge ? null : (
    <div role="group" aria-label={COPY.phases.label} className="flex flex-wrap items-center gap-2">
      <span className="hidden text-sm sm:inline" style={{ color: palette.muted }}>
        {COPY.phases.label}
      </span>
      {ORDER.map((p, i) => {
        const on = phase === p && !proving;
        const pointed = pointAt === "phase" && nextPhase === p;
        return (
          <SceneButton
            key={p}
            palette={palette}
            active={on}
            aria-pressed={on}
            aria-label={COPY.phases.aria[p]}
            onClick={() => enterPhase(p)}
            style={pointed ? { borderColor: palette.signal, boxShadow: `0 0 0 2px ${palette.signal}` } : undefined}
          >
            <span className="tabular-nums opacity-70">{i + 1}</span>
            {COPY.phases.names[p]}
            {done[TASK_OF[p]] !== undefined && <span aria-hidden style={{ color: on ? palette.bg : palette.ok }}>✓</span>}
          </SceneButton>
        );
      })}
    </div>
  );

  /* The stage's bottom bar: this moment's buttons ------------------------------ */

  const bitrateStepper = (
    <span className="inline-flex items-center gap-1" role="group" aria-label={COPY.panel.bitrate}>
      <SceneButton
        palette={palette}
        aria-label={`${COPY.panel.lower} ${COPY.panel.bitrate.toLowerCase()}`}
        onClick={() => onStepBitrate(-1)}
        disabled={!!locks.settings || settings.bitrate === BITRATES[0]}
        style={pointAt === "bitrate" ? { borderColor: palette.signal } : undefined}
      >
        <Minus className="h-4 w-4" aria-hidden />
      </SceneButton>
      <span className="min-w-[4.5rem] text-center text-sm font-semibold tabular-nums" style={{ color: palette.text }} aria-live="polite">
        {mbps(settings.bitrate)}
      </span>
      <SceneButton
        palette={palette}
        aria-label={`${COPY.panel.raise} ${COPY.panel.bitrate.toLowerCase()}`}
        onClick={() => onStepBitrate(1)}
        disabled={!!locks.settings || settings.bitrate === BITRATES[BITRATES.length - 1]}
        style={pointAt === "bitrate" ? { borderColor: palette.signal } : undefined}
      >
        <Plus className="h-4 w-4" aria-hidden />
      </SceneButton>
    </span>
  );
  const liveButton = (
    <SceneButton
      palette={palette}
      tone={live ? "default" : "primary"}
      onClick={onLive}
      disabled={!!locks.live}
      lockedReason={locks.live}
      style={pointAt === "live" ? { boxShadow: `0 0 0 3px ${palette.signal}` } : undefined}
    >
      {live ? <Square className="h-4 w-4" aria-hidden /> : <Radio className="h-4 w-4" aria-hidden />}
      {live ? COPY.actions.end : COPY.actions.goLive}
    </SceneButton>
  );
  const linkButton = (
    <SceneButton
      palette={palette}
      onClick={onToggleLink}
      aria-pressed={settings.link === "cable"}
      active={settings.link === "cable"}
      style={pointAt === "cable" ? { boxShadow: `0 0 0 3px ${palette.signal}` } : undefined}
    >
      {settings.link === "cable" ? <Cable className="h-4 w-4" aria-hidden /> : <Wifi className="h-4 w-4" aria-hidden />}
      {COPY.panel.connection}: {COPY.link[settings.link]}
    </SceneButton>
  );
  const protocolButton = (
    <SceneButton
      palette={palette}
      onClick={onToggleProtocol}
      active={settings.protocol === "srt"}
      aria-pressed={settings.protocol === "srt"}
      disabled={!!locks.server}
      lockedReason={locks.server}
      style={pointAt === "protocol" ? { boxShadow: `0 0 0 3px ${palette.signal}` } : undefined}
    >
      {COPY.panel.protocol}: {COPY.protocol[settings.protocol]}
    </SceneButton>
  );
  const bufferStepper = (
    <span className="inline-flex items-center gap-1" role="group" aria-label={COPY.panel.buffer}>
      <SceneButton
        palette={palette}
        aria-label={`${COPY.panel.lower} ${COPY.panel.buffer.toLowerCase()}`}
        onClick={() => onStepBuffer(-1)}
        disabled={!!locks.buffer || settings.buffer === BUFFERS[0]}
        style={pointAt === "buffer" ? { borderColor: palette.signal } : undefined}
      >
        <Minus className="h-4 w-4" aria-hidden />
      </SceneButton>
      <span className="min-w-[4.5rem] text-center text-sm font-semibold tabular-nums" style={{ color: locks.buffer ? palette.muted : palette.text }}>
        {locks.buffer === COPY.locked.srtOnly ? COPY.locked.srtOnly : `${COPY.panel.buffer} ${ms(settings.buffer)}`}
      </span>
      <SceneButton
        palette={palette}
        aria-label={`${COPY.panel.raise} ${COPY.panel.buffer.toLowerCase()}`}
        onClick={() => onStepBuffer(1)}
        disabled={!!locks.buffer || settings.buffer === BUFFERS[BUFFERS.length - 1]}
        style={pointAt === "buffer" ? { borderColor: palette.signal } : undefined}
      >
        <Plus className="h-4 w-4" aria-hidden />
      </SceneButton>
    </span>
  );

  let actions: React.ReactNode;
  if (isChallenge) {
    actions = running ? (
      <SceneButton palette={palette} tone="primary" onClick={commitVenue}>
        <Radio className="h-4 w-4" aria-hidden />
        {COPY.challenge.goLive}
      </SceneButton>
    ) : (
      <SceneButton palette={palette} tone="primary" onClick={startRound}>
        {challenge.phase === "ready" ? <Play className="h-4 w-4" aria-hidden /> : <RotateCcw className="h-4 w-4" aria-hidden />}
        {challenge.phase === "ready" ? COPY.challenge.start : COPY.challenge.again}
      </SceneButton>
    );
  } else {
    const thisDone = phase !== "final" && done[TASK_OF[phase]] !== undefined;
    const goNext: PhaseId | null = thisDone && nextPhase && nextPhase !== phase ? nextPhase : null;
    actions = (
      <>
        {(phase === "calm" || phase === "final") && liveButton}
        {phase === "busy" && (
          <>
            {linkButton}
            {liveButton}
          </>
        )}
        {phase === "shaky" ? (
          <>
            {protocolButton}
            {bufferStepper}
            {liveButton}
          </>
        ) : (
          bitrateStepper
        )}
        {goNext && (
          <SceneButton palette={palette} tone="primary" onClick={() => enterPhase(goNext)}>
            {COPY.actions.next(COPY.phases.names[goNext])}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </SceneButton>
        )}
      </>
    );
  }

  /* The side panel ------------------------------------------------------------- */

  const viewProps: GoLiveViewProps = {
    settings,
    net,
    check: c,
    live: live && !isChallenge,
    dropped: sim.dropped,
    dropping: live && !isChallenge && (sim.last > 0 || sim.reconnect > 0),
    reconnecting: live && !isChallenge && sim.reconnect > 0,
    held: Math.min(RUN_SECONDS, sim.clean * TICK),
    dip: wave(sim.t),
    phase,
    challenge: isChallenge,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    locks,
    pointAt,
    onSet: apply,
    onStepBitrate,
    onStepBuffer,
    onToggleLink,
    onToggleProtocol,
    onLive,
    onSource,
    onViewers,
    onSay: (text: string) => say("info", text),
  };

  const settingsPanel = view === "3d" && support.ready ? <SettingsPanel {...viewProps} /> : null;

  let panel: React.ReactNode;
  if (isChallenge) {
    const C = COPY.challenge;
    const name = C.venues[venue.id] ?? venue.id;
    const venueCard = (
      <PanelText palette={palette} title={`${C.progress(venueIdx + 1, venues.length)}: ${name}`}>
        <ul className="space-y-0.5 tabular-nums">
          <li>{C.wifi(mbps(venue.wifi))}</li>
          <li>{venue.cable === null ? C.noCable : C.cable(mbps(venue.cable))}</li>
          <li>{C.loss(Math.round(venue.loss * 100))}</li>
          <li>{C.rtt(venue.rtt)}</li>
        </ul>
      </PanelText>
    );
    panel = (
      <>
        <ChallengePanel
          palette={palette}
          challenge={{ ...challenge, start: startRound }}
          title={C.title}
          rules={
            <>
              <p>{C.rules}</p>
              <p>{C.rulesLoss}</p>
            </>
          }
          running={venueCard}
          wonBody={<p>{C.won}</p>}
          failedBody={<p>{C.failed}</p>}
          hintLabel={C.hint}
          onHint={challengeHint}
        />
        {running && settingsPanel}
      </>
    );
  } else {
    panel = (
      <>
        <PanelText palette={palette} title={COPY.panel.titles[phase]}>
          <p>{COPY.panel.intro[phase]}</p>
        </PanelText>
        {settingsPanel}
      </>
    );
  }

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      predict={predict}
      notice={notice}
      actions={actions}
      prompt={prompt}
      why={COPY.why}
      takeaway={COPY.takeaway}
      hint={isChallenge ? null : { onShow: showHint }}
      proveIt={isChallenge ? null : { onStart: startFast }}
      tasks={tasks}
      share={{ headline: SHARE.headline, detail: done.shaky ?? SHARE.detail }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        // The meters in a slim band along the top, the scene below. (The
        // frame's action bar floats at the bottom of the stage, so the
        // meters stay clear of it.)
        <div className="flex h-full flex-col">
          <div className="border-b px-3 py-1.5 sm:px-4 sm:py-2.5" style={{ borderColor: palette.line, background: palette.panel }}>
            <Meters {...viewProps} />
          </div>
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0">
              <GoLive3D {...viewProps} />
            </div>
          </div>
        </div>
      ) : (
        <GoLiveFlat {...viewProps} />
      )}
      <ChallengeHud palette={palette} challenge={challenge} onHint={challengeHint} hintLabel={COPY.challenge.hint} />
    </SceneFrame>
  );
}
