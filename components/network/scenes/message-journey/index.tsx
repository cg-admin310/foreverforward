"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Lock, LockOpen, RotateCcw, Search, Send } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  frameClock,
  predictionProof,
  useSceneView,
  type SceneNotice,
  type SceneTask,
} from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { JourneyFlat } from "./view-flat";
import { StopCard } from "./stop-card";
import { journeyCopy as copy, stopName, SHARE } from "./copy";
import { ADDRESSES, DOCK_SLOT, SITE, SITE_IP, VPN_IP, hasNode, packetPaths, type JourneyNodeId, type Place } from "./model";

const Journey3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export type Phase = "idle" | "lookup" | "looked" | "sending" | "arrived";

/** The part playing now: when it started (frame clock, ms) and how long it lasts. Each view runs its own animation from it. */
export interface Run {
  start: number;
  duration: number;
}

export interface JourneyViewProps {
  place: Place;
  tunnel: boolean;
  phase: Phase;
  /** The lookup or the sending while it plays; null otherwise. The views animate from it themselves, so the lab doesn't re-render every frame. */
  run: Run | null;
  /** The stop whose "What this stop knows" card is open. */
  selected: JourneyNodeId | null;
  /** The stop under the pointer or the keyboard focus, shared by both views. */
  hovered: JourneyNodeId | null;
  /** The stop "Show me" (or the next step) points at: it glows, and says to tap it. */
  pointAt: JourneyNodeId | null;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  /** Open a stop's card, or close it with null. */
  onSelect: (id: JourneyNodeId | null) => void;
  onHover: (id: JourneyNodeId | null) => void;
}

/** How long each part plays, in milliseconds. The lookup has farther to go when it travels through the tunnel. */
const DURATION = { lookup: 2600, lookupTunnel: 3800, sending: 5200 };

/** How many packets a request is cut into, and the order they arrive in ("1, 3, 2"). */
const PACKETS = packetPaths(false).length;
const ARRIVAL_ORDER = DOCK_SLOT.map((slot, i) => ({ slot, n: i + 1 }))
  .sort((a, b) => a.slot - b.slot)
  .map((p) => p.n)
  .join(", ");
/** The choices for "which order did they arrive in?": the real one and two that aren't. */
const ORDER_CHOICES = Array.from(new Set(["1, 2, 3", ARRIVAL_ORDER, "3, 2, 1"]));
/** The stops the fast path asks about, and the ones that really can still see the site with the tunnel on. */
const FAST_STOPS: JourneyNodeId[] = ["wifi", "spy", "isp", "dns", "vpn"];
const FAST_ANSWER = new Set<JourneyNodeId>(["dns", "vpn"]);

type SeeAnswer = "site" | "type" | "nothing" | "vpn";

export default function MessageJourneyScene({ config, brand, palette, onEvent }: SceneProps) {
  const { view, setView, support } = useSceneView();
  const [place, setPlace] = useState<Place>(config.place === "cafe" ? "cafe" : "home");
  const [tunnel, setTunnel] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [run, setRun] = useState<Run | null>(null);
  const [selected, setSelected] = useState<JourneyNodeId | null>(null);
  const [hovered, setHovered] = useState<JourneyNodeId | null>(null);
  const [pointAt, setPointAt] = useState<JourneyNodeId | null>(null);
  // Each ticked task, with the proof line it earned.
  const [done, setDone] = useState<Record<string, string>>({});
  // The prediction, answered by the first look at what the tunnel hides at the café.
  const [guess, setGuess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  // The arrival-order question is open once packets land, until it's answered (or a wrong answer closes it).
  const [orderOpen, setOrderOpen] = useState(false);
  // A wrong answer about what a stop sees closes the question until its card is opened again.
  const [quizShut, setQuizShut] = useState(false);
  // "I know this. Prove it": pick the stops that still see the site, then check.
  const [fast, setFast] = useState(false);
  const [fastPicks, setFastPicks] = useState<JourneyNodeId[]>([]);
  const [proved, setProved] = useState(false);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const noticeSeq = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => {
    noticeSeq.current += 1;
    setNotice({ id: noticeSeq.current, tone, text });
    if (tone === "wrong") cue("wrong");
  };
  const timer = useRef<number | null>(null);

  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  const mark = (id: string, proof: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  /**
   * Plays one part: the views animate it from `run` on their own, and the
   * lab only hears when it's over. With reduced motion it jumps to the end.
   */
  const play = (next: "lookup" | "sending", after: Phase, finished?: () => void) => {
    if (timer.current) window.clearTimeout(timer.current);
    setPointAt(null);
    if (support.reducedMotion) {
      setRun(null);
      setPhase(after);
      finished?.();
      return;
    }
    const duration = next === "sending" ? DURATION.sending : tunnel ? DURATION.lookupTunnel : DURATION.lookup;
    setPhase(next);
    setRun({ start: frameClock(), duration });
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setRun(null);
      setPhase(after);
      finished?.();
    }, duration);
  };

  const reset = (nextPlace = place, nextTunnel = tunnel) => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setRun(null);
    setPlace(nextPlace);
    setTunnel(nextTunnel);
    setPhase("idle");
    setOrderOpen(false);
    setQuizShut(false);
    setPointAt(null);
    // An open card stays open when the setup changes, so it can be compared
    // with the tunnel on and off, unless its stop is no longer there.
    setSelected((s) => (s && hasNode(s, nextPlace, nextTunnel) ? s : null));
    setHovered(null);
  };

  const P = copy.predict;
  const cafe = place === "cafe";
  // At the café with the tunnel on, what comes next is the reveal, so it waits for a prediction.
  const needsGuess = cafe && tunnel && !guess && !revealed && !fast;
  const reveal = () => setRevealed(true);

  const lookUp = () => {
    setSelected(null);
    play("lookup", "looked");
  };
  const send = () => {
    if (needsGuess) return;
    setSelected(null);
    setOrderOpen(false);
    // The order question opens when the packets arrive. The setup can't change while they're on the way.
    play("sending", "arrived", () => {
      setOrderOpen(true);
      if (cafe && tunnel) reveal();
    });
  };

  const select = (id: JourneyNodeId | null) => {
    setSelected(id);
    setQuizShut(false);
    if (id) setPointAt(null);
    // The VPN's card at the café gives the prediction's answer away.
    if (id === "vpn" && cafe) reveal();
  };

  // Which "what can it see?" question is open: the café Wi-Fi's or the watcher's card, at the café.
  const watcherOpen = cafe && (selected === "wifi" || selected === "spy") && !quizShut && !fast;
  const seeQuiz: "off" | "on" | null = !watcherOpen
    ? null
    : !tunnel && !done.cafe
      ? "off"
      : tunnel && !done.tunnel && !needsGuess
        ? "on"
        : null;

  const answerSee = (pick: SeeAnswer) => {
    const Q = copy.quiz.see;
    if (seeQuiz === "off") {
      if (pick === "site") {
        mark("cafe", copy.proofs.cafe(SITE));
        return say("ok", Q.rightOff(SITE));
      }
      setQuizShut(true);
      return say("wrong", pick === "type" ? Q.wrongType : Q.wrongNothing);
    }
    if (seeQuiz === "on") {
      if (pick === "vpn") {
        reveal();
        mark("tunnel", [copy.proofs.tunnel(SITE, VPN_IP), predictionProof(P.options, guess, P.answer)].filter(Boolean).join(" "));
        return say("ok", Q.rightOn);
      }
      setQuizShut(true);
      return say("wrong", pick === "site" ? Q.wrongSite : Q.wrongType);
    }
  };

  const answerOrder = (pick: string) => {
    setOrderOpen(false);
    if (pick === ARRIVAL_ORDER) {
      mark("send", copy.proofs.send(place, SITE, SITE_IP, PACKETS, ARRIVAL_ORDER));
      return say("ok", copy.quiz.order.right(ARRIVAL_ORDER));
    }
    say("wrong", copy.quiz.order.wrong(ARRIVAL_ORDER));
  };

  // The fast path: straight to the café with the tunnel on, and one question.
  const startFast = () => {
    reset("cafe", true);
    setSelected(null);
    setFastPicks([]);
    setFast(true);
  };
  const checkFast = () => {
    const F = copy.quiz.fast;
    const picks = new Set(fastPicks);
    const extra = fastPicks.some((id) => !FAST_ANSWER.has(id));
    const right = !extra && [...FAST_ANSWER].every((id) => picks.has(id));
    setFast(false);
    reveal();
    // Show the proof of it either way: the VPN company's card.
    setSelected("vpn");
    if (right) {
      mark("send", copy.proofs.fast.send);
      mark("cafe", copy.proofs.fast.cafe);
      mark("tunnel", copy.proofs.fast.tunnel(SITE));
      setProved(true);
      return say("ok", F.right);
    }
    const why = extra ? F.extra : !picks.has("vpn") ? F.noVpn : F.noDns;
    say("wrong", `${why} ${F.noProof}`);
  };

  let panel: React.ReactNode;
  if (selected) {
    panel = <StopCard id={selected} place={place} tunnel={tunnel} palette={palette} onClose={() => select(null)} />;
  } else if (phase === "idle") {
    panel = (
      <PanelText palette={palette} title={copy.panel.idle.title}>
        {copy.panel.idle.body(SITE).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </PanelText>
    );
  } else if (phase === "lookup" || phase === "looked") {
    panel = (
      <PanelText palette={palette} title={copy.panel.lookup.title}>
        <p>{copy.panel.lookup.ask(SITE)}</p>
        {tunnel && <p>{copy.panel.lookup.tunnel}</p>}
        {phase === "looked" && (
          <p>
            {copy.panel.lookup.answerBefore}
            <span className="font-semibold" style={{ color: palette.signal }}>
              {SITE_IP}
            </span>
            {copy.panel.lookup.answerAfter}
          </p>
        )}
      </PanelText>
    );
  } else if (phase === "sending") {
    panel = (
      <PanelText palette={palette} title={copy.panel.sending.title}>
        <p>{copy.panel.sending.body}</p>
        <p>{copy.panel.sending.padlock}</p>
        {tunnel && <p>{copy.panel.sending.tunnel(VPN_IP)}</p>}
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={copy.panel.arrived.title}>
        <p>{done.send ? copy.panel.arrived.body : copy.panel.sending.body}</p>
        {tunnel && <p>{copy.panel.arrived.tunnel}</p>}
      </PanelText>
    );
  }

  const wifiNote = cafe ? (
    <div className="rounded-lg p-3 text-sm" style={{ background: palette.raised }}>
      <p className="font-semibold" style={{ color: palette.text }}>
        {tunnel ? copy.wifiNote.on.title : copy.wifiNote.off.title}
      </p>
      <p className="mt-1" style={{ color: palette.muted }}>
        {tunnel ? copy.wifiNote.on.body : copy.wifiNote.off.body(SITE)}
      </p>
    </div>
  ) : null;

  const addresses = (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      <dt style={{ color: palette.muted }}>{stopName("phone", place, SITE)}</dt>
      <dd style={{ color: palette.text }}>{copy.addresses.private(ADDRESSES[place].private)}</dd>
      <dt style={{ color: palette.muted }}>{stopName("wifi", place, SITE)}</dt>
      <dd style={{ color: palette.text }}>{copy.addresses.public(ADDRESSES[place].public)}</dd>
    </dl>
  );

  const busy = phase === "lookup" || phase === "sending";

  const tasks: SceneTask[] = (["send", "cafe", "tunnel"] as const).map((id) => ({
    id,
    label: copy.tasks[id],
    done: !!done[id],
    proof: done[id],
  }));
  const nextTask = tasks.find((t) => !t.done)?.id ?? null;

  // The next move in one line, and what Show me points at.
  const C = copy.prompts;
  const H = copy.hints;
  const watcherStop: JourneyNodeId = "spy";
  const move = (): { prompt: string; hint: string; point?: JourneyNodeId } => {
    if (fast) return { prompt: C.fast, hint: C.fast };
    if (busy) return { prompt: C.busy, hint: C.busy };
    if (seeQuiz) return { prompt: C.quiz, hint: C.quiz };
    if (orderOpen && !done.send) return { prompt: C.order, hint: H.order };
    if (nextTask === "send") {
      if (phase === "idle") return { prompt: C.lookUp, hint: H.lookUp };
      if (phase === "looked") return needsGuess ? { prompt: C.guessThenSend, hint: H.guessFirst } : { prompt: C.send, hint: H.send };
      return { prompt: C.again, hint: C.again };
    }
    if (nextTask === "cafe" || nextTask === "tunnel") {
      if (!cafe) return { prompt: C.goCafe, hint: H.goCafe };
      const wantTunnel = nextTask === "tunnel";
      if (tunnel !== wantTunnel) return wantTunnel ? { prompt: C.tunnelOn, hint: H.tunnelOn } : { prompt: C.tunnelOff, hint: H.tunnelOff };
      if (needsGuess) return { prompt: C.guessFirst, hint: H.guessFirst };
      if (watcherOpen === false && (selected === "wifi" || selected === "spy") && quizShut) return { prompt: C.reopen, hint: C.reopen };
      return { prompt: C.open, hint: H.open, point: watcherStop };
    }
    return { prompt: C.explore, hint: H.explore };
  };
  const next = move();
  // The stop the next step needs glows on its own; Show me also says so.
  const glow = pointAt ?? (next.point && selected !== next.point ? next.point : null);

  const showHint = () => {
    if (next.point) {
      setPointAt(next.point);
      if (selected && selected !== next.point) setSelected(null);
    }
    say("info", next.hint);
  };

  // The step's buttons, on the stage: the main action, or the question in front of the learner.
  let actions: React.ReactNode;
  if (fast) {
    actions = null;
  } else if (seeQuiz) {
    const Q = copy.quiz.see;
    const choices: [SeeAnswer, string][] =
      seeQuiz === "off"
        ? [
            ["site", Q.site],
            ["type", Q.type],
            ["nothing", Q.nothing],
          ]
        : [
            ["site", Q.site],
            ["vpn", Q.vpn],
            ["type", Q.type],
          ];
    actions = choices.map(([id, label]) => (
      <SceneButton key={id} palette={palette} onClick={() => answerSee(id)}>
        {label}
      </SceneButton>
    ));
  } else if (phase === "arrived" && orderOpen && !done.send) {
    actions = ORDER_CHOICES.map((order) => (
      <SceneButton key={order} palette={palette} onClick={() => answerOrder(order)}>
        {copy.quiz.order.label(order)}
      </SceneButton>
    ));
  } else if (phase === "idle" || phase === "lookup") {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={lookUp} disabled={busy}>
        <Search className="h-4 w-4" aria-hidden />
        {copy.toolbar.lookUp}
      </SceneButton>
    );
  } else if (phase === "looked" || phase === "sending") {
    actions = (
      <SceneButton
        palette={palette}
        tone="primary"
        onClick={send}
        disabled={needsGuess || busy}
        lockedReason={needsGuess ? copy.toolbar.guessFirst : null}
      >
        <Send className="h-4 w-4" aria-hidden />
        {copy.toolbar.send}
      </SceneButton>
    );
  } else {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={() => reset()}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {copy.toolbar.reset}
      </SceneButton>
    );
  }

  // The guess: only at the café, where the tunnel question is real. Kept with its answer once seen.
  const fastCard = fast ? (
    <div className="rounded-xl border-2 p-3.5" style={{ borderColor: palette.signal }}>
      <p id="journey-fast" className="text-[15px] font-semibold leading-snug" style={{ color: palette.text }}>
        {copy.quiz.fast.question(SITE)}
      </p>
      <div role="group" aria-labelledby="journey-fast" className="mt-2.5 flex flex-wrap gap-1.5">
        {FAST_STOPS.map((id) => {
          const on = fastPicks.includes(id);
          return (
            <SceneButton
              key={id}
              palette={palette}
              role="checkbox"
              aria-checked={on}
              active={on}
              onClick={() => setFastPicks((p) => (on ? p.filter((x) => x !== id) : [...p, id]))}
            >
              {on && <Check className="h-4 w-4" aria-hidden />}
              {stopName(id, "cafe", SITE)}
            </SceneButton>
          );
        })}
      </div>
      <div className="mt-2.5">
        <SceneButton
          palette={palette}
          tone="primary"
          onClick={checkFast}
          disabled={fastPicks.length === 0}
          lockedReason={fastPicks.length === 0 ? copy.quiz.fast.pickOne : null}
        >
          {copy.quiz.fast.check}
        </SceneButton>
      </div>
    </div>
  ) : null;
  const predict =
    fastCard ??
    (cafe && !(proved && !guess) ? (
      <PredictCard
        palette={palette}
        question={P.question(SITE)}
        options={P.options}
        picked={guess}
        onPick={setGuess}
        answer={revealed ? P.answer : null}
        explain={P.explain}
        missed={revealed && !guess}
      />
    ) : null);

  const viewProps: JourneyViewProps = {
    place,
    tunnel,
    phase,
    run,
    selected,
    hovered,
    pointAt: glow,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onSelect: select,
    onHover: setHovered,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={copy.title}
      view={view}
      onViewChange={(nextView) => {
        // The pointer can't still be over something in a view that's gone.
        setHovered(null);
        setView(nextView);
      }}
      canUse3D={support.webgl}
      toolbar={
        <>
          {(["home", "cafe"] as Place[]).map((p) => (
            <SceneButton
              key={p}
              palette={palette}
              active={p === place}
              aria-pressed={p === place}
              aria-label={copy.toolbar.placeAria[p]}
              onClick={() => reset(p)}
              disabled={busy || fast}
            >
              {copy.toolbar.place[p]}
            </SceneButton>
          ))}
          <SceneButton
            palette={palette}
            active={tunnel}
            aria-pressed={tunnel}
            aria-label={copy.toolbar.tunnelAria}
            onClick={() => reset(place, !tunnel)}
            disabled={busy || fast}
          >
            {tunnel ? <Lock className="h-4 w-4" aria-hidden /> : <LockOpen className="h-4 w-4" aria-hidden />}
            {tunnel ? copy.toolbar.tunnel.on : copy.toolbar.tunnel.off}
          </SceneButton>
        </>
      }
      panel={
        <>
          {panel}
          {addresses}
          {wifiNote}
        </>
      }
      predict={predict}
      notice={notice}
      actions={actions}
      prompt={next.prompt}
      why={copy.why}
      takeaway={copy.takeaway}
      hint={fast ? null : { onShow: showHint }}
      proveIt={{ onStart: startFast }}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Journey3D {...viewProps} /> : <JourneyFlat {...viewProps} />}
    </SceneFrame>
  );
}
