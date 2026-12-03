"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Play, RotateCcw, Scissors, Wrench } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  type SceneTask,
} from "../shared";
import { ChallengeHud, ChallengePanel, useChallenge, type ChallengePhase } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { COPY } from "./copy";
import { NetworkMapFlat, type MapViewProps } from "./view-flat";
import { NODE_INFO, brokenFor, buildGraph, challengeLinks, nodeName, pathTo, reachable, type Layout } from "./model";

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
  const [note, setNote] = useState<string | null>(null);
  // The prediction, asked before the first cut. `predictSeen` turns true the
  // first time the cable into the router is cut, on either layout.
  const [guess, setGuess] = useState<string | null>(null);
  const [predictSeen, setPredictSeen] = useState(false);

  // The timed challenge: the shared clock and rules. Each round breaks a
  // different cable, drawn from the round number.
  const game = useChallenge(onEvent);
  const [hintOn, setHintOn] = useState(false);

  // The ticket: no clock, help after wrong guesses, and Show me at the end.
  const [ticketPhase, setTicketPhase] = useState<TicketPhase>("ready");
  const [ticketBroken, setTicketBroken] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [clearedOnce, setClearedOnce] = useState(false);
  const [ticketProof, setTicketProof] = useState<string | undefined>(undefined);
  // How many devices the first fixed ticket brought back, for the card a learner can show someone.
  const [ticketBack, setTicketBack] = useState(0);

  const phase: ChallengePhase = ticket ? ticketPhase : timed ? game.phase : "ready";
  const timedBroken = useMemo(() => (timed ? brokenFor(graph, Math.max(1, game.round)) : null), [timed, graph, game.round]);
  const broken = ticket ? ticketBroken : timedBroken;
  // A timed round that ran out shows where the break was.
  const failed = timed && phase === "failed";

  // The links that are really down. Reachability always uses this, so in the
  // challenge everything behind the broken link goes dark.
  const activeCut = useMemo(() => {
    if (!challenge) return cut;
    return (phase === "running" || phase === "failed") && broken ? new Set([broken]) : new Set<string>();
  }, [challenge, cut, phase, broken]);
  const online = useMemo(() => reachable(graph, activeCut), [graph, activeCut]);
  // The links the views draw as broken. In the challenge the break looks like
  // any healthy cable until the member asks to be shown (or the clock runs
  // out): finding it from the dark devices is the whole puzzle.
  const shownCut = challenge && !revealed && !failed ? NO_CUT : activeCut;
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

  const switchLayout = (next: Layout) => {
    setLayout(next);
    setSelected(null);
    setCut(new Set());
    setLastCut(null);
    setNote(null);
  };

  const onSelect = (id: string | null) => {
    setSelected(id);
    setNote(null);
    const node = id ? byId.get(id) : null;
    if (!node) return;
    // The panel follows the newest action: a box picked after a cut shows that box.
    setLastCut(null);
    // A dark device traced back to the cut nearest the internet: that's the break.
    if (challenge || node.kind !== "device" || online.has(node.id)) return;
    const breakId = pathTo(graph, node.id).links.find((l) => cut.has(l));
    const link = breakId ? graph.links.find((l) => l.id === breakId) : undefined;
    const from = link ? byId.get(link.from) : undefined;
    const to = link ? byId.get(link.to) : undefined;
    if (from && to) mark("trace-break", COPY.proofs.traceBreak(node.label, nodeName(from), nodeName(to)));
  };

  const onLink = (id: string) => {
    if (challenge) {
      if (phase !== "running") return;
      if (id === broken) {
        setNote(null);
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
          return;
        }
        game.win();
      } else {
        const link = graph.links.find((l) => l.id === id);
        const from = link ? byId.get(link.from) : null;
        const to = link ? byId.get(link.to) : null;
        const name = from && to ? COPY.links.between(nodeName(from), nodeName(to)) : null;
        if (ticket) {
          setWrong((w) => w + 1);
          setNote(COPY.ticket.wrongGuess(name));
          cue("wrong");
          return;
        }
        setNote(COPY.challenge.wrongGuess(name));
        game.wrong();
      }
      return;
    }
    const wasCut = cut.has(id);
    const next = new Set(cut);
    if (wasCut) next.delete(id);
    else next.add(id);
    setCut(next);
    setLastCut(wasCut ? null : id);
    setSelected(null);
    if (wasCut) return;
    const link = graph.links.find((l) => l.id === id);
    const nowOnline = reachable(graph, next);
    const dark = graph.nodes.filter((n) => n.kind === "device" && !nowOnline.has(n.id));
    if (dark.length === 1) mark("one-device", COPY.proofs.oneDevice(dark[0].label));
    const router = byId.get("router");
    if (link?.to === "router" && router) {
      // The prediction is answered here. Cut before a pick, it no longer can be, so it goes away.
      setPredictSeen(true);
      const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
      mark("router-cut", [COPY.proofs.routerCut(nodeName(router), dark.length), said].filter(Boolean).join(" "));
    }
  };

  // The ticket picks its broken cable when the call is taken.
  const startTicket = () => {
    const all = challengeLinks(graph);
    const partial = all.filter((id) => TICKET_LINKS.includes(id));
    const options = partial.length ? partial : all;
    // Chosen on click, so each call is different.
    setTicketBroken(options[Math.floor(Math.random() * options.length)]);
    setRevealed(false);
    setWrong(0);
    setNote(null);
    setTicketPhase("running");
  };

  // A timed round: the shared clock starts and the next round's cable breaks.
  const startTimed = () => {
    setHintOn(false);
    setNote(null);
    setSelected(null);
    game.start();
  };

  const brokenLink = broken ? graph.links.find((l) => l.id === broken) : undefined;
  // The dark box closest to the internet: the one the broken link feeds.
  const firstDark = brokenLink ? byId.get(brokenLink.to) : undefined;
  // In a ticket, each step of help comes after more wrong guesses.
  const help = { rule: wrong >= TICKET_HINT_AFTER[0], box: wrong >= TICKET_HINT_AFTER[1], showMe: wrong >= TICKET_HINT_AFTER[2] };
  // The hint glows the dark box closest to the internet.
  const hinting = phase === "running" && (ticket ? help.box : timed && hintOn);
  const hintNode = hinting && firstDark ? firstDark.id : null;
  // How many devices the break took offline, for the result once it's fixed.
  const lostCount = useMemo(() => {
    if (!broken) return 0;
    const up = reachable(graph, new Set([broken]));
    return graph.nodes.filter((n) => n.kind === "device" && !up.has(n.id)).length;
  }, [graph, broken]);
  const revealLink = (ticket && phase === "running" && revealed) || failed ? broken : null;
  const fixedLink = challenge && phase === "won" ? broken : null;

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!here[id], proof: here[id] });
  const tasks: SceneTask[] = ticket
    ? [{ id: "ticket", label: COPY.ticket.task, done: clearedOnce, proof: ticketProof }]
    : challenge
    ? []
    : [
        task("one-device", COPY.tasks.oneDevice),
        task("router-cut", COPY.tasks.routerCut),
        task("trace-break", COPY.tasks.traceBreak),
      ];

  // Shown before the first cut, and kept with its answer once the router's cable has been cut.
  const P = COPY.predict;
  const predict =
    !challenge && (!predictSeen || guess) ? (
      <PredictCard
        palette={palette}
        question={P.question}
        options={P.options}
        picked={guess}
        onPick={setGuess}
        answer={predictSeen ? P.answer : null}
        explain={P.explain}
      />
    ) : null;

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
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={startTicket}>
            <Play className="h-4 w-4" aria-hidden />
            {COPY.ticket.start}
          </SceneButton>
        </div>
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
        {note && <p style={{ color: palette.danger }}>{note}</p>}
        {help.showMe && !revealed && (
          <div className="pt-1">
            <SceneButton palette={palette} onClick={() => setRevealed(true)}>
              {COPY.challenge.showMe}
            </SceneButton>
          </div>
        )}
      </PanelText>
    );
  } else if (ticket && phase === "won") {
    panel = (
      <PanelText palette={palette} title={COPY.ticket.wonTitle}>
        <p>{COPY.challenge.wonBody1(firstDark ? nodeName(firstDark) : COPY.challenge.wonBox)}</p>
        <p>{COPY.ticket.wonBody2}</p>
        <div className="pt-1">
          <SceneButton palette={palette} onClick={startTicket}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.ticket.again}
          </SceneButton>
        </div>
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
            {note && <p style={{ color: palette.danger }}>{note}</p>}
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
  } else if (cutLink) {
    const to = byId.get(cutLink.to);
    panel = (
      <PanelText palette={palette} title={COPY.panel.cutTitle(to ? nodeName(to) : COPY.challenge.wonBox)}>
        {offlineDevices.length ? (
          <>
            <p>{COPY.panel.cutLost(offlineDevices.length)}</p>
            <ul className="list-disc space-y-0.5 pl-5">
              {offlineDevices.slice(0, 6).map((d) => (
                <li key={d.id}>{COPY.panel.cutImpact(d.label, d.impact ?? "")}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>{COPY.panel.cutNothing}</p>
        )}
        {offlineDevices.length > 0 && <p>{COPY.panel.cutTrace}</p>}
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
            <ol className="space-y-0.5 text-sm">
              {trace.nodes.map((id, i) => {
                const n = byId.get(id);
                if (!n) return null;
                return (
                  <li key={id} className="flex items-center gap-2" style={{ color: online.has(id) ? palette.text : palette.danger }}>
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums"
                      style={{ background: palette.signal, color: palette.bg }}
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    {nodeName(n)}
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

  const toolbar =
    layouts.length > 1 || (!challenge && cut.size > 0) ? (
      <>
        {layouts.length > 1 &&
          layouts.map((l) => (
            <SceneButton
              key={l}
              palette={palette}
              active={l === layout}
              // A round in play keeps its map: the broken cable belongs to it.
              disabled={challenge && phase === "running"}
              onClick={() => switchLayout(l)}
            >
              {l === "home" ? COPY.graph.homePlace : buildGraph(brand, "business").place}
            </SceneButton>
          ))}
        {!challenge && cut.size > 0 && (
          <SceneButton
            palette={palette}
            className="ml-auto"
            onClick={() => {
              setCut(new Set());
              setLastCut(null);
            }}
          >
            <Wrench className="h-4 w-4" aria-hidden />
            {COPY.toolbar.reconnectAll}
          </SceneButton>
        )}
        {!challenge && cut.size === 0 && (
          <span className="ml-auto hidden items-center gap-1.5 text-xs sm:inline-flex" style={{ color: palette.muted }}>
            <Scissors className="h-3.5 w-3.5" aria-hidden />
            {COPY.toolbar.tapToCut}
          </span>
        )}
      </>
    ) : undefined;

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
    challenge,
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
      panel={
        <>
          {predict}
          {panel}
        </>
      }
      tasks={tasks}
      share={share}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : (
        <>
          {view === "3d" ? <NetworkMap3D {...viewProps} /> : <NetworkMapFlat {...viewProps} />}
          {timed && <ChallengeHud palette={palette} challenge={game} />}
        </>
      )}
    </SceneFrame>
  );
}
