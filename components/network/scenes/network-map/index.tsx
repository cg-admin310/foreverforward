"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Play, RotateCcw, Scissors, Search, Square, Wrench } from "lucide-react";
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
import { ChallengeHud, ChallengePanel, useChallenge, type ChallengePhase } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { COPY } from "./copy";
import { NetworkMapFlat, type MapViewProps } from "./view-flat";

/** One at random, for a fresh puzzle on each click. */
function pickOne<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
import { NODE_INFO, brokenFor, buildGraph, challengeLinks, nodeName, pathTo, reachable, type Layout, type MapGraph } from "./model";

const NetworkMap3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

/** The untimed ticket's own steps: it has no clock, so it doesn't use the shared challenge. */
type TicketPhase = "ready" | "running" | "won";

const NO_CUT: Set<string> = new Set();
/** In a ticket, each step of help comes after this many wrong guesses: the rule, then the glowing box, then Show me. */
const TICKET_HINT_AFTER = [1, 2, 3] as const;
/** A ticket breaks one area, not the whole building, so the learner has something to compare. */
const TICKET_LINKS = ["core-swA", "core-swB", "core-ap"];
/**
 * Which tasks are ticked, and the proof line each earned, kept apart for each
 * layout so the home's ticks don't show on the business.
 */
type Done = Partial<Record<Layout, Record<string, string>>>;

/** A hidden break in the practice map: the learner finds it from what went dark. */
interface Hunt {
  broken: string;
  /** "I know this. Prove it": one try, and passing ticks all three. */
  fast: boolean;
  /** A dark device has been tapped, so its path is lit. */
  foundDark: boolean;
  wrong: number;
  /** Show me glowed the dark box closest to the internet. */
  hintBox: boolean;
}

/** The cables a practice hunt can break: between boxes at a business, any wired one past the ISP at home. */
function huntPool(graph: MapGraph): string[] {
  if (graph.layout !== "home") return challengeLinks(graph);
  return graph.links.filter((l) => !l.wireless && l.from !== "internet").map((l) => l.id);
}

/** The device the "only one" task names: the TV at home, a named piece of kit in the business's first area. */
function targetDevice(graph: MapGraph): string {
  if (graph.layout === "home") return "w0";
  const area = graph.nodes.filter((n) => n.kind === "device" && n.id.startsWith("a"));
  return area[3]?.id ?? area[area.length - 1]?.id ?? "a0";
}

const ORDER = ["one-device", "router-cut", "trace-break"] as const;

export default function NetworkMapScene({ config, brand, palette, onEvent }: SceneProps) {
  const layouts = (Array.isArray(config.layouts) ? config.layouts : ["business"]) as Layout[];
  // A ticket (`config.ticket`) is the outage hunt with no clock: help comes
  // after wrong guesses instead of after time, nothing is scored, and fixing
  // it ticks the one task. Father Forward's first chapter uses it as "try the work".
  const ticket = config.ticket === true;
  // The timed outage hunt runs on the shared challenge: its clock, its
  // penalties, its hint and its fail state.
  const timed = config.challenge === true && !ticket;
  const challenge = timed || ticket;
  const { view, setView, support } = useSceneView();

  const [layout, setLayout] = useState<Layout>(
    layouts.includes(config.start as Layout) ? (config.start as Layout) : layouts[0]
  );
  const graph = useMemo(() => buildGraph(brand, layout), [brand, layout]);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);

  const [selected, setSelected] = useState<string | null>(null);
  const [cut, setCut] = useState<Set<string>>(new Set());
  const [lastCut, setLastCut] = useState<string | null>(null);
  const [done, setDone] = useState<Done>({});
  // The verdict on the stage. A new id shows the same words again.
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const noticeSeq = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => {
    noticeSeq.current += 1;
    setNotice({ id: noticeSeq.current, tone, text });
    if (tone === "wrong") cue("wrong");
  };
  // The prediction, asked before the router's cable is cut. `predictSeen`
  // turns true the first time that cable is cut, on either layout.
  const [guess, setGuess] = useState<string | null>(null);
  const [predictSeen, setPredictSeen] = useState(false);
  // The practice map's hidden break, and what Show me is glowing.
  const [hunt, setHunt] = useState<Hunt | null>(null);
  const [practiceHint, setPracticeHint] = useState<string | null>(null);

  // The timed challenge: the shared clock and rules. Each round breaks a
  // different cable, drawn from the round number.
  const game = useChallenge(onEvent);
  const [hintOn, setHintOn] = useState(false);

  // The ticket: no clock, help after wrong guesses (or Show me).
  const [ticketPhase, setTicketPhase] = useState<TicketPhase>("ready");
  const [ticketBroken, setTicketBroken] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [ticketHelp, setTicketHelp] = useState(0);
  const [clearedOnce, setClearedOnce] = useState(false);
  const [ticketProof, setTicketProof] = useState<string | undefined>(undefined);
  // How many devices the first fixed ticket brought back, for the card a learner can show someone.
  const [ticketBack, setTicketBack] = useState(0);

  const phase: ChallengePhase = ticket ? ticketPhase : timed ? game.phase : "ready";
  const timedBroken = useMemo(() => (timed ? brokenFor(graph, Math.max(1, game.round)) : null), [timed, graph, game.round]);
  const broken = ticket ? ticketBroken : timedBroken;
  // A timed round that ran out shows where the break was.
  const failed = timed && phase === "failed";

  // The links that are really down. Reachability always uses this, so
  // everything behind a broken link goes dark.
  const huntBroken = hunt?.broken ?? null;
  const activeCut = useMemo(() => {
    if (challenge) return (phase === "running" || phase === "failed") && broken ? new Set([broken]) : new Set<string>();
    return huntBroken ? new Set([huntBroken]) : cut;
  }, [challenge, cut, phase, broken, huntBroken]);
  const online = useMemo(() => reachable(graph, activeCut), [graph, activeCut]);
  // The links the views draw as broken. A hidden break looks like any healthy
  // cable until the member asks to be shown (or the clock runs out): finding
  // it from the dark devices is the whole puzzle.
  const shownCut = challenge ? (!revealed && !failed ? NO_CUT : activeCut) : hunt ? NO_CUT : activeCut;
  const offlineDevices = graph.nodes.filter((n) => n.kind === "device" && !online.has(n.id));

  // Tasks belong to the practice map: nothing is ticked, and no task points
  // are sent, from inside the challenge. A tick counts for the layout it was
  // earned on. The points for a task are sent the first time it's ticked on
  // any layout (the server pays each task once).
  const here = done[layout] ?? {};
  const mark = (id: string, proof: string) => {
    if (challenge || here[id]) return;
    const first = !Object.values(done).some((d) => d?.[id]);
    setDone((d) => ({ ...d, [layout]: { ...d[layout], [id]: proof } }));
    if (first) onEvent?.({ type: "task", id });
  };
  const nextTask = challenge ? null : (ORDER.find((id) => !here[id]) ?? null);
  const target = byId.get(targetDevice(graph));
  const targetName = target ? target.label : "";

  // The hidden break (ticket, challenge or practice hunt), and the dark box closest to the internet: the one it feeds.
  const breakId = challenge ? broken : huntBroken;
  const brokenLink = breakId ? graph.links.find((l) => l.id === breakId) : undefined;
  const firstDark = brokenLink ? byId.get(brokenLink.to) : undefined;
  // How many devices the break took offline, for the result once it's fixed.
  const lostCount = useMemo(() => {
    if (!breakId) return 0;
    const up = reachable(graph, new Set([breakId]));
    return graph.nodes.filter((n) => n.kind === "device" && !up.has(n.id)).length;
  }, [graph, breakId]);

  const clearPractice = () => {
    setSelected(null);
    setCut(new Set());
    setLastCut(null);
    setHunt(null);
    setPracticeHint(null);
  };

  const switchLayout = (next: Layout) => {
    setLayout(next);
    clearPractice();
    setNotice(null);
  };

  // A practice hunt: a random cable breaks, out of sight. Never the same one twice running.
  const startHunt = (fast: boolean) => {
    const pool = huntPool(graph).filter((id) => id !== huntBroken);
    if (!pool.length) return;
    clearPractice();
    // Chosen on click, so each hunt is different.
    setHunt({ broken: pickOne(pool), fast, foundDark: false, wrong: 0, hintBox: false });
    say("info", COPY.notices.huntStart);
  };

  const onSelect = (id: string | null) => {
    setSelected(id);
    const node = id ? byId.get(id) : null;
    if (!node) return;
    // The panel follows the newest action: a box picked after a cut shows that box.
    setLastCut(null);
    if (hunt && !hunt.foundDark && !online.has(node.id)) {
      setHunt({ ...hunt, foundDark: true });
      say("info", COPY.notices.huntFoundDark);
    }
  };

  const linkName = (id: string) => {
    const link = graph.links.find((l) => l.id === id);
    const from = link ? byId.get(link.from) : null;
    const to = link ? byId.get(link.to) : null;
    return { link, from, to, name: from && to ? COPY.links.between(nodeName(from), nodeName(to)) : null };
  };

  const onLink = (id: string) => {
    if (challenge) {
      if (phase !== "running") return;
      if (id === broken) {
        if (ticket) {
          setTicketPhase("won");
          setClearedOnce(true);
          if (!clearedOnce) {
            // The checklist tick plays its own sound.
            setTicketProof(COPY.proofs.ticket(firstDark ? nodeName(firstDark) : COPY.challenge.wonBox, offlineDevices.length));
            setTicketBack(offlineDevices.length);
            onEvent?.({ type: "task", id: "ticket" });
          } else {
            cue("right");
          }
          say("ok", COPY.notices.huntRight(offlineDevices.length));
          return;
        }
        say("ok", COPY.notices.timedWon(offlineDevices.length));
        game.win();
      } else {
        const { name } = linkName(id);
        if (ticket) {
          setWrong((w) => w + 1);
          say("wrong", COPY.notices.ticketWrong(name));
          return;
        }
        say("wrong", COPY.challenge.wrongGuess(name));
        game.wrong();
      }
      return;
    }

    // The practice hunt: tap the broken cable itself.
    if (hunt) {
      const { from, to } = linkName(id);
      if (id === hunt.broken) {
        const device =
          (selected && byId.get(selected)?.kind === "device" && !online.has(selected) ? byId.get(selected) : undefined) ?? offlineDevices[0];
        if (from && to) {
          if (hunt.fast) {
            mark("one-device", COPY.proofs.fastOneDevice(offlineDevices.length));
            mark("router-cut", COPY.proofs.fastRouterCut);
            mark("trace-break", COPY.proofs.fastTrace(nodeName(from), nodeName(to)));
          } else {
            mark("trace-break", COPY.proofs.traceBreak(device ? device.label : nodeName(to), nodeName(from), nodeName(to)));
          }
        }
        say("ok", COPY.notices.huntRight(offlineDevices.length));
        setHunt(null);
        setSelected(null);
        setPracticeHint(null);
        return;
      }
      if (!hunt.fast && !hunt.foundDark) {
        say("info", COPY.notices.huntNeedDark);
        return;
      }
      const why = to && online.has(to.id) ? COPY.notices.huntWrongLive(nodeName(to)) : COPY.notices.huntWrongPast(from ? nodeName(from) : COPY.challenge.wonBox);
      if (hunt.fast) {
        setHunt({ ...hunt, fast: false, foundDark: true, wrong: 1 });
        say("wrong", `${why} ${COPY.notices.fastNoProof}`);
        return;
      }
      if (hunt.wrong + 1 >= 2) {
        // Guessing every cable in turn isn't tracing: a fresh break, and start again from what's dark.
        const pool = huntPool(graph).filter((l) => l !== hunt.broken);
        setHunt({ broken: pickOne(pool) ?? hunt.broken, fast: false, foundDark: false, wrong: 0, hintBox: false });
        setSelected(null);
        say("wrong", COPY.notices.huntReroll);
        return;
      }
      setHunt({ ...hunt, wrong: hunt.wrong + 1 });
      say("wrong", why);
      return;
    }

    // Free practice: tap a cable to cut it, tap again to reconnect.
    const wasCut = cut.has(id);
    const next = new Set(cut);
    if (wasCut) next.delete(id);
    else next.add(id);
    setCut(next);
    setLastCut(wasCut ? null : id);
    setSelected(null);
    setPracticeHint(null);
    if (wasCut) return;
    const { link, from } = linkName(id);
    const nowOnline = reachable(graph, next);
    const dark = graph.nodes.filter((n) => n.kind === "device" && !nowOnline.has(n.id));
    const routerCable = link?.to === "router";
    const router = byId.get("router");
    if (routerCable && router) {
      // The prediction is answered here. Cut before a pick, the card gives the answer instead.
      setPredictSeen(true);
      const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
      mark("router-cut", [COPY.proofs.routerCut(nodeName(router), dark.length), said].filter(Boolean).join(" "));
    }
    if (nextTask === "one-device" && target) {
      if (dark.length === 1 && dark[0].id === target.id) {
        mark("one-device", COPY.proofs.oneDevice(target.label));
        say("ok", COPY.notices.oneDeviceRight(target.label));
      } else if (dark.some((d) => d.id === target.id)) {
        say("wrong", COPY.notices.oneDeviceTooMany(target.label, dark.length));
      } else {
        say("wrong", COPY.notices.oneDeviceMissed(target.label));
      }
    } else if (routerCable) {
      say("ok", COPY.notices.routerRight);
    } else if (nextTask === "router-cut") {
      const feed = graph.links.find((l) => l.to === "router");
      const feeder = feed ? byId.get(feed.from) : undefined;
      say("wrong", COPY.notices.routerOther(feeder ? nodeName(feeder) : from ? nodeName(from) : COPY.challenge.wonBox));
    }
  };

  // The ticket picks its broken cable when the call is taken.
  const startTicket = () => {
    const all = challengeLinks(graph);
    const partial = all.filter((id) => TICKET_LINKS.includes(id));
    const options = partial.length ? partial : all;
    // Chosen on click, so each call is different.
    setTicketBroken(pickOne(options));
    setRevealed(false);
    setWrong(0);
    setTicketHelp(0);
    setNotice(null);
    setSelected(null);
    setTicketPhase("running");
  };

  // A timed round: the shared clock starts and the next round's cable breaks.
  const startTimed = () => {
    setHintOn(false);
    setNotice(null);
    setSelected(null);
    game.start();
  };

  // In a ticket, each step of help comes after more wrong guesses, or a tap on Show me.
  const help = {
    rule: wrong >= TICKET_HINT_AFTER[0] || ticketHelp >= 1,
    box: wrong >= TICKET_HINT_AFTER[1] || ticketHelp >= 1,
    showMe: wrong >= TICKET_HINT_AFTER[2] || ticketHelp >= 1,
  };
  // The hint glows the dark box closest to the internet.
  const hinting = phase === "running" && (ticket ? help.box : timed && hintOn);
  const hintNode = challenge
    ? hinting && firstDark
      ? firstDark.id
      : null
    : hunt?.hintBox && firstDark
      ? firstDark.id
      : practiceHint;
  const revealLink = (ticket && phase === "running" && revealed) || failed ? broken : null;
  const fixedLink = challenge && phase === "won" ? broken : null;

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!here[id], proof: here[id] });
  const tasks: SceneTask[] = ticket
    ? [{ id: "ticket", label: COPY.ticket.task, done: clearedOnce, proof: ticketProof }]
    : challenge
    ? []
    : [
        task("one-device", COPY.tasks.oneDevice(targetName)),
        task("router-cut", COPY.tasks.routerCut),
        task("trace-break", COPY.tasks.traceBreak),
      ];

  // Shown once the router's cable is the next thing to cut, and kept (with
  // its answer) once that cable has been cut, guessed or not.
  const P = COPY.predict;
  const predict =
    !challenge && (nextTask === "router-cut" || predictSeen || guess) ? (
      <PredictCard
        palette={palette}
        question={P.question}
        options={P.options}
        picked={guess}
        onPick={setGuess}
        answer={predictSeen ? P.answer : null}
        explain={P.explain}
        missed={predictSeen && !guess}
      />
    ) : null;

  // The next thing to do, in one line.
  let prompt: string;
  if (ticket) {
    prompt = phase === "ready" ? COPY.prompts.ticketReady : phase === "running" ? COPY.prompts.ticketRunning : COPY.prompts.ticketWon;
  } else if (timed) {
    prompt = phase === "ready" ? COPY.prompts.timedReady : phase === "running" ? COPY.prompts.timedRunning : COPY.prompts.timedDone;
  } else if (hunt) {
    prompt = hunt.fast ? COPY.prompts.fast : hunt.foundDark ? COPY.prompts.huntCable : COPY.prompts.huntDark;
  } else if (nextTask === "one-device") {
    prompt = COPY.prompts.oneDevice(targetName);
  } else if (nextTask === "router-cut") {
    prompt = guess || predictSeen ? COPY.prompts.router : COPY.prompts.guess;
  } else if (nextTask === "trace-break") {
    prompt = COPY.prompts.huntReady;
  } else {
    prompt = COPY.prompts.explore;
  }

  // "Show me": glow or pick the next thing to tap.
  const showHint = () => {
    if (ticket) {
      if (phase === "ready") return say("info", COPY.hints.ticketReady);
      if (phase !== "running") return say("info", COPY.prompts.ticketWon);
      if (ticketHelp === 0 && !help.box) {
        setTicketHelp(1);
        return say("info", COPY.hints.ticketBox(firstDark ? nodeName(firstDark) : COPY.challenge.wonBox));
      }
      setRevealed(true);
      return say("info", COPY.hints.ticketReveal);
    }
    if (hunt) {
      if (!hunt.foundDark || !selected || online.has(selected)) {
        const d = offlineDevices[0];
        if (d) {
          setSelected(d.id);
          setLastCut(null);
          setHunt({ ...hunt, foundDark: true });
          return say("info", COPY.hints.huntDark(d.label));
        }
      }
      setHunt({ ...hunt, foundDark: true, hintBox: true });
      return say("info", COPY.hints.huntBox(firstDark ? nodeName(firstDark) : COPY.challenge.wonBox));
    }
    if (nextTask === "one-device" && target) {
      setPracticeHint(target.id);
      return say("info", COPY.hints.oneDevice(target.label));
    }
    if (nextTask === "router-cut") {
      if (!guess && !predictSeen) return say("info", COPY.hints.guess);
      setPracticeHint("router");
      return say("info", COPY.hints.router);
    }
    if (nextTask === "trace-break") return say("info", COPY.hints.huntStart);
    say("info", COPY.hints.explore);
  };

  // The result card: the practice map's whole checklist, or the first fixed
  // ticket. The timed challenge has no checklist, so no card.
  const deviceCount = graph.nodes.filter((n) => n.kind === "device").length;
  const share = ticket
    ? { headline: COPY.share.ticketHeadline, detail: COPY.share.ticket(graph.place, ticketBack) }
    : challenge
      ? null
      : { headline: COPY.share.practiceHeadline, detail: COPY.share.practice(graph.place, deviceCount) };

  const selectedNode = selected ? byId.get(selected) : null;
  // The path from the internet to whatever is selected, drawn in the signal color.
  const trace = useMemo(() => (selected && byId.has(selected) && selected !== "internet" ? pathTo(graph, selected) : null), [graph, byId, selected]);
  const cutLink = lastCut ? graph.links.find((l) => l.id === lastCut) : null;

  let panel: React.ReactNode;
  if (ticket && phase === "ready") {
    panel = (
      <PanelText palette={palette} title={COPY.ticket.readyTitle}>
        <p>{COPY.ticket.readyBody1(graph.place)}</p>
        <p>{COPY.ticket.readyBody2}</p>
        <p>{COPY.ticket.readyBody3}</p>
      </PanelText>
    );
  } else if (ticket && phase === "running") {
    panel = (
      <PanelText palette={palette} title={COPY.ticket.runningTitle}>
        <p>{COPY.challenge.offline(offlineDevices.length, offlineDevices.map((d) => d.label).join(", "))}</p>
        <p>{COPY.ticket.runningHow}</p>
        {help.rule && <p>{COPY.challenge.hint1}</p>}
        {help.box && firstDark && <p>{COPY.challenge.hint2(nodeName(firstDark))}</p>}
        {revealed && <p>{COPY.challenge.revealed}</p>}
      </PanelText>
    );
  } else if (ticket && phase === "won") {
    panel = (
      <PanelText palette={palette} title={COPY.ticket.wonTitle}>
        <p>{COPY.challenge.wonBody1(firstDark ? nodeName(firstDark) : COPY.challenge.wonBox)}</p>
        <p>{COPY.ticket.wonBody2}</p>
      </PanelText>
    );
  } else if (timed) {
    const offlineNames = offlineDevices.map((d) => d.label).join(", ");
    const box = firstDark ? nodeName(firstDark) : COPY.challenge.wonBox;
    const from = brokenLink ? byId.get(brokenLink.from) : undefined;
    panel = (
      <ChallengePanel
        palette={palette}
        challenge={{ ...game, start: startTimed }}
        title={COPY.challenge.readyTitle(graph.place)}
        rules={
          <>
            <p>{COPY.challenge.readyBody1}</p>
            <p>{COPY.challenge.readyBody2}</p>
          </>
        }
        running={
          <PanelText palette={palette} title={COPY.challenge.runningTitle}>
            <p>{COPY.challenge.offline(offlineDevices.length, offlineNames)}</p>
            {hintOn && (
              <>
                <p>{COPY.challenge.hint1}</p>
                {firstDark && <p style={{ color: palette.signal }}>{COPY.challenge.hint2(nodeName(firstDark))}</p>}
              </>
            )}
          </PanelText>
        }
        wonBody={
          <>
            <p>{firstDark?.kind === "device" ? COPY.challenge.wonDevice(box) : COPY.challenge.wonBody1(box)}</p>
            <p>{COPY.challenge.wonBack(lostCount)}</p>
            <p>{COPY.challenge.wonBody2}</p>
          </>
        }
        failedBody={<p>{COPY.challenge.failed(from ? nodeName(from) : COPY.challenge.wonBox, box)}</p>}
        onHint={() => setHintOn(true)}
      />
    );
  } else if (hunt && !selectedNode) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.huntTitle}>
        <p>{COPY.challenge.offline(offlineDevices.length, offlineDevices.map((d) => d.label).join(", "))}</p>
        <p>{COPY.panel.huntHow}</p>
      </PanelText>
    );
  } else if (cutLink) {
    const to = byId.get(cutLink.to);
    const MAX = 6;
    panel = (
      <PanelText palette={palette} title={COPY.panel.cutTitle(to ? nodeName(to) : COPY.challenge.wonBox)}>
        {offlineDevices.length ? (
          <>
            <p>{COPY.panel.cutLost(offlineDevices.length)}</p>
            <ul className="list-disc space-y-0.5 pl-5">
              {offlineDevices.slice(0, MAX).map((d) => (
                <li key={d.id}>{COPY.panel.cutImpact(d.label, d.impact ?? "")}</li>
              ))}
              {offlineDevices.length > MAX && (
                <li className="list-none font-semibold">{COPY.panel.cutMore(offlineDevices.length - MAX)}</li>
              )}
            </ul>
          </>
        ) : (
          <p>{COPY.panel.cutNothing}</p>
        )}
        <p>{COPY.panel.cutAgain}</p>
      </PanelText>
    );
  } else if (selectedNode) {
    const info = NODE_INFO[selectedNode.kind];
    const blockedAt = trace?.links.find((id) => shownCut.has(id));
    const blocked = blockedAt ? graph.links.find((l) => l.id === blockedAt) : undefined;
    const lastHop = trace?.links.length ? graph.links.find((l) => l.id === trace.links[trace.links.length - 1]) : undefined;
    panel = (
      <>
        <PanelText palette={palette} title={nodeName(selectedNode)}>
          <p>{info.does}</p>
          {selectedNode.zone && selectedNode.kind === "switch" && <p>{COPY.panel.servesZone(selectedNode.zone)}</p>}
          {selectedNode.kind === "device" && selectedNode.impact && <p>{COPY.panel.deviceImpact(selectedNode.impact)}</p>}
          {!online.has(selectedNode.id) && <p style={{ color: palette.danger }}>{COPY.panel.offline}</p>}
        </PanelText>
        {trace && trace.nodes.length > 1 && (
          <div>
            <p className="mb-1.5 text-sm font-semibold" style={{ color: palette.signal }}>
              {COPY.panel.traceTitle}
            </p>
            <p className="mb-1.5 text-sm" style={{ color: palette.muted }}>
              {COPY.panel.traceIntro(Math.max(0, trace.nodes.length - 2))}
            </p>
            <ol className="space-y-1 text-sm">
              {trace.nodes.map((id, i) => {
                const n = byId.get(id);
                if (!n) return null;
                const up = online.has(id);
                return (
                  <li key={id} className="flex items-center gap-2" style={{ color: up ? palette.text : palette.danger }}>
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
                      style={{ background: palette.signal, color: palette.bg }}
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    {nodeName(n)}
                    {!up && <span className="text-xs font-semibold uppercase tracking-wide">{COPY.panel.offlineWord}</span>}
                  </li>
                );
              })}
            </ol>
            {blocked && (
              <p className="mt-1.5 text-sm" style={{ color: palette.danger }}>
                {COPY.panel.traceBlocked(nodeName(byId.get(blocked.from)!), nodeName(byId.get(blocked.to)!))}
              </p>
            )}
            {lastHop?.wireless && (
              <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
                {COPY.panel.traceWireless}
              </p>
            )}
          </div>
        )}
      </>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={layout === "home" ? COPY.panel.introTitleHome : COPY.panel.introTitleBusiness(graph.place)}>
        <p>{layout === "home" ? COPY.panel.introHome : COPY.panel.introBusiness}</p>
        <p>{COPY.panel.introHow}</p>
      </PanelText>
    );
  }

  // Switching places is the only toolbar control: a round in play keeps its map.
  const roundOn = challenge && phase === "running";
  const toolbar =
    layouts.length > 1 ? (
      <>
        {layouts.map((l) => (
          <SceneButton
            key={l}
            palette={palette}
            active={l === layout}
            disabled={roundOn}
            lockedReason={roundOn && l !== layout ? COPY.actions.lockedRound : null}
            onClick={() => switchLayout(l)}
          >
            {l === "home" ? COPY.graph.homePlace : buildGraph(brand, "business").place}
          </SceneButton>
        ))}
      </>
    ) : undefined;

  // The step's own buttons, on the stage.
  let actions: React.ReactNode = null;
  if (ticket) {
    if (phase === "ready")
      actions = (
        <SceneButton palette={palette} tone="primary" onClick={startTicket}>
          <Play className="h-4 w-4" aria-hidden />
          {COPY.ticket.start}
        </SceneButton>
      );
    else if (phase === "running" && help.showMe && !revealed)
      actions = (
        <SceneButton
          palette={palette}
          onClick={() => {
            setRevealed(true);
            say("info", COPY.hints.ticketReveal);
          }}
        >
          {COPY.challenge.showMe}
        </SceneButton>
      );
    else if (phase === "won")
      actions = (
        <SceneButton palette={palette} onClick={startTicket}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.ticket.again}
        </SceneButton>
      );
  } else if (!timed) {
    actions = hunt ? (
      <SceneButton palette={palette} onClick={clearPractice}>
        <Square className="h-4 w-4" aria-hidden />
        {COPY.actions.stopHunt}
      </SceneButton>
    ) : (
      <>
        {(nextTask === "trace-break" || nextTask === null) && (
          <SceneButton palette={palette} tone={nextTask === "trace-break" ? "primary" : "default"} onClick={() => startHunt(false)}>
            <Search className="h-4 w-4" aria-hidden />
            {COPY.actions.breakHidden}
          </SceneButton>
        )}
        {cut.size > 0 && (
          <SceneButton palette={palette} onClick={clearPractice}>
            <Wrench className="h-4 w-4" aria-hidden />
            {COPY.toolbar.reconnectAll}
          </SceneButton>
        )}
      </>
    );
    if (!hunt && nextTask !== "trace-break" && nextTask !== null && cut.size === 0) actions = null;
  }

  // A full-size way to the cable into whatever is selected: a thin line is a
  // hard target for a finger, in the 3D view and the diagram alike.
  const selectedLink = selected && selected !== "internet" ? graph.links.find((l) => l.to === selected) : undefined;
  const huntingNow = !!hunt || ticket || timed;
  if (selectedLink && selectedNode && !(ticket && phase !== "running") && !(timed && game.phase !== "running")) {
    const name = nodeName(selectedNode);
    const linkButton = (
      <SceneButton palette={palette} onClick={() => onLink(selectedLink.id)}>
        <Scissors className="h-4 w-4" aria-hidden />
        {huntingNow
          ? COPY.actions.checkInto(name)
          : cut.has(selectedLink.id)
            ? COPY.actions.reconnectInto(name)
            : COPY.actions.cutInto(name)}
      </SceneButton>
    );
    actions = (
      <>
        {linkButton}
        {actions}
      </>
    );
  }

  const viewProps: MapViewProps = {
    graph,
    brand,
    palette,
    online,
    cut: shownCut,
    selected,
    trace,
    hintNode,
    revealLink,
    fixedLink,
    challengeReady: challenge && phase === "ready",
    challenge: challenge || !!hunt,
    clockShown: timed && phase === "running",
    reducedMotion: support.reducedMotion,
    onSelect,
    onLink,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={graph.title}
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
      hint={timed ? null : { onShow: showHint }}
      proveIt={challenge ? null : { onStart: () => startHunt(true) }}
      tasks={tasks}
      share={share}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : (
        <>
          {view === "3d" ? <NetworkMap3D {...viewProps} /> : <NetworkMapFlat {...viewProps} />}
          {timed && <ChallengeHud palette={palette} challenge={game} onHint={() => setHintOn(true)} />}
        </>
      )}
    </SceneFrame>
  );
}
