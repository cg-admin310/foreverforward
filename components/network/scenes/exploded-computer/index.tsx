"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Play, RotateCcw, Shrink, Expand, Timer } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  wallClock,
  type SceneTask,
} from "../shared";
import type { SceneProps } from "../theme";
import { SETS, loose, partById, readyToPlace, tryPlace, type Device, type DeviceSet, type Role } from "./model";
import { ComputerFlat } from "./view-flat";
import { COPY } from "./copy";

const Computer3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export type Phase = "ready" | "running" | "won";

export interface ChallengeState {
  phase: Phase;
  placed: string[];
  pending: string | null;
  flash: string | null;
}

/**
 * A find: a part's role, or "power" (the battery). Each is also a task id.
 * The full lab asks three, in this order, ending on the one people mix up
 * (memory, not storage, is what runs out with too much open); the 60-second
 * teaser that opens Tech Ready Youth (`config.teaser`) pops it open and asks two.
 */
type Quest = Role | "power";
const QUESTS: Quest[] = ["cpu", "storage", "ram"];
const TEASER_QUESTS: Quest[] = ["power", "cpu"];
const answers = (quest: Quest, part: { id: string; role?: Role }) =>
  quest === "power" ? part.id === "battery" : part.role === quest;

const PREDICT_OPTIONS = [...COPY.predict.options];

export interface ComputerViewProps {
  set: DeviceSet;
  exploded: boolean;
  selected: string | null;
  highlight: string | null;
  /**
   * The parts whose names the 3D view may show, or null for all of them.
   * While the finds are open, a part is only named once it's been tapped (or
   * pulled out from the spec sheet), so the answers aren't printed on screen.
   * The Diagram view always names every part: it's the keyboard and
   * screen-reader version, and its buttons need their names.
   */
  named: string[] | null;
  challenge: ChallengeState | null;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onPart: (id: string) => void;
  onSlot: (id: string) => void;
  onMiss: () => void;
}

type Note = { tone: "ok" | "bad"; text: string };
/** How the last tap answered the find that was open: the part tapped, and whether it was the one. */
type Verdict = { part: string; quest: Quest; right: boolean };

export default function ExplodedComputerScene({ config, brand, palette, onEvent }: SceneProps) {
  const device: Device = config?.device === "phone" ? "phone" : "laptop";
  const challenge = config?.challenge === true;
  // A short first taste: pop it open, find two parts, no spec sheet.
  const teaser = !challenge && config?.teaser === true;
  const quests = teaser ? TEASER_QUESTS : QUESTS;
  const set = SETS[device];
  const { view, setView, support } = useSceneView();

  const [exploded, setExploded] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [spec, setSpec] = useState<string | null>(null);
  // Each finished task, with its proof line in the values the learner had then.
  const [done, setDone] = useState<Record<string, string>>({});
  // Other parts tried for the find that's open, for the proof ("after checking 2 other parts").
  const [tried, setTried] = useState<string[]>([]);
  const [guess, setGuess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);

  // Challenge
  const [phase, setPhase] = useState<Phase>("ready");
  const [placed, setPlaced] = useState<string[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => setElapsed(Math.floor((wallClock() - startedAt) / 1000)), 500);
    return () => clearInterval(timer);
  }, [phase, startedAt]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [flash]);

  // Task bookkeeping lives in refs so `mark` is stable.
  const doneRef = useRef<Record<string, string>>({});
  const eventRef = useRef(onEvent);
  useEffect(() => {
    eventRef.current = onEvent;
  }, [onEvent]);
  const mark = useCallback((id: string, proof: string) => {
    if (doneRef.current[id] !== undefined) return;
    doneRef.current = { ...doneRef.current, [id]: proof };
    setDone(doneRef.current);
    eventRef.current?.({ type: "task", id });
  }, []);

  const toggleExplode = () => {
    const next = !exploded;
    setExploded(next);
    setVerdict(null);
    // Only the teaser lists popping it open; the full lab starts at the finds.
    if (next && teaser) mark("explode", COPY.proofs.explode(set.noun, set.parts.length));
  };

  const reveal = (id: string) => setRevealed((r) => (r[id] ? r : { ...r, [id]: true }));

  const running = challenge && phase === "running";

  const onPart = (id: string) => {
    if (running) {
      if (placed.includes(id)) {
        const p = partById(set, id);
        setNote(p ? { tone: "ok", text: COPY.challenge.alreadyIn(p.called) } : null);
        return;
      }
      setPending(pending === id ? null : id);
      setNote(null);
      return;
    }
    // Before the clock starts (and after a win) the device is shown, not
    // explored: the panel keeps the challenge's instructions and its Start
    // button, so parts aren't selectable then. The views don't offer them.
    if (challenge) return;
    const part = partById(set, id);
    if (!part) return;
    setSpec(null);
    reveal(id);
    // Once it's pulled apart, the finds are asked one at a time, and a tap is
    // an answer to the one that's open. Only the right part ticks it; any
    // other part is named kindly and shows what it does.
    const quest = exploded ? quests.find((q) => doneRef.current[q] === undefined) ?? null : null;
    if (quest) {
      if (answers(quest, part)) {
        const tries = COPY.proofs.tries(tried.length);
        mark(
          quest,
          quest === "ram"
            ? COPY.proofs.ram(part.called, tries)
            : COPY.proofs[quest](part.called, set.noun, tries)
        );
        setTried([]);
        setSelected(id);
        setVerdict({ part: id, quest, right: true });
        return;
      }
      // A second tap on the part just tried puts it down.
      if (selected === id && verdict?.part === id) {
        setSelected(null);
        setVerdict(null);
        return;
      }
      setSelected(id);
      setVerdict({ part: id, quest, right: false });
      setTried((t) => (t.includes(id) ? t : [...t, id]));
      return;
    }
    setSelected(selected === id ? null : id);
    setVerdict(null);
  };

  // A number on the spec sheet: pull the device apart if it's closed, so the
  // part the number describes can be seen, then select that part. This names
  // the part but doesn't answer a find; that still takes a tap on the part.
  const onSpec = (text: string, partId: string) => {
    if (spec === text) {
      setSpec(null);
      setSelected(null);
      setVerdict(null);
      return;
    }
    if (!exploded) {
      setExploded(true);
      if (teaser) mark("explode", COPY.proofs.explode(set.noun, set.parts.length));
    }
    setSpec(text);
    setSelected(partId);
    setVerdict(null);
    reveal(partId);
  };

  const onSlot = (slotId: string) => {
    if (!running) return;
    const slot = partById(set, slotId);
    if (!slot) return;
    if (!pending) {
      setNote({ tone: "ok", text: COPY.challenge.slotFirst(slot.clue.toLowerCase()) });
      return;
    }
    const result = tryPlace(set, pending, slotId, placed);
    if (!result.ok) {
      setFlash(slotId);
      setNote({ tone: "bad", text: result.reason });
      return;
    }
    const nextPlaced = [...placed, pending];
    const part = partById(set, pending);
    setPlaced(nextPlaced);
    setPending(null);
    setFlash(null);
    if (loose(set).every((p) => nextPlaced.includes(p.id))) {
      const seconds = Math.max(1, Math.floor((wallClock() - startedAt) / 1000));
      setElapsed(seconds);
      setPhase("won");
      setNote(null);
      onEvent?.({ type: "challenge-complete", seconds });
      return;
    }
    setNote(part ? { tone: "ok", text: COPY.challenge.placed(part.called, part.job) } : null);
  };

  const startChallenge = () => {
    setPlaced(set.parts.filter((p) => p.base).map((p) => p.id));
    setPending(null);
    setFlash(null);
    setNote(null);
    setSelected(null);
    setStartedAt(wallClock());
    setElapsed(0);
    setPhase("running");
  };

  const onMiss = () => {
    // A missed tap during the rebuild keeps the part in hand: tapping the
    // part again is how it's put down.
    if (running) return;
    setSelected(null);
    setSpec(null);
    setVerdict(null);
  };

  const selectedPart = selected ? partById(set, selected) : null;
  const specItem = spec ? set.specLine.find((s) => s.text === spec) ?? null : null;
  const highlight = specItem?.part ?? null;
  const pendingPart = pending ? partById(set, pending) : null;
  const total = loose(set).length;
  const inCount = loose(set).filter((p) => placed.includes(p.id)).length;

  let panel: React.ReactNode;
  if (challenge && phase === "ready") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.readyTitle(set.noun)}>
        <p>{COPY.challenge.readyHow}</p>
        <p>{COPY.challenge.readyOrder(set.noun)}</p>
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <Play className="h-4 w-4" aria-hidden />
            {COPY.challenge.start}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (running) {
    const next = readyToPlace(set, placed);
    panel = (
      <PanelText palette={palette} title={COPY.challenge.runningTitle}>
        <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: palette.signal }}>
          <Timer className="h-5 w-5" aria-hidden />
          {COPY.challenge.seconds(elapsed)}
        </p>
        <p>{COPY.challenge.count(inCount, total)}</p>
        <p style={{ color: palette.text }}>
          {pendingPart ? COPY.challenge.holding(pendingPart.called) : COPY.challenge.pickFirst}
        </p>
        {note && <p style={{ color: note.tone === "bad" ? palette.danger : palette.muted }}>{note.text}</p>}
        {elapsed >= 30 && next.length > 0 && (
          <p>{COPY.challenge.canGo(next.map((p) => p.called).join(", "))}</p>
        )}
      </PanelText>
    );
  } else if (challenge && phase === "won") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.wonTitle(elapsed)}>
        <p>{COPY.challenge.won(set.noun)}</p>
        <div className="pt-1">
          <SceneButton palette={palette} onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.again}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (selectedPart) {
    const answer = verdict && verdict.part === selectedPart.id ? verdict : null;
    panel = (
      <PanelText palette={palette} title={selectedPart.name}>
        {answer && (
          <p className="font-semibold" style={{ color: answer.right ? palette.ok : palette.text }}>
            {answer.right ? COPY.quest.right[answer.quest](set.noun) : COPY.quest.miss(selectedPart.called)}
          </p>
        )}
        <p>{selectedPart.what}</p>
        <p>
          <span className="font-semibold" style={{ color: palette.text }}>
            {COPY.panel.job}
          </span>
          {selectedPart.job}
        </p>
        <p>
          <span className="font-semibold" style={{ color: palette.text }}>
            {COPY.panel.like}
          </span>
          {selectedPart.like}
        </p>
        <p>
          <span className="font-semibold" style={{ color: palette.text }}>
            {COPY.panel.fails}
          </span>
          {selectedPart.fails}
        </p>
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={set.title}>
        <p>{set.intro}</p>
        {!exploded && <p>{COPY.panel.tapHint}</p>}
      </PanelText>
    );
  }

  // The find that's open, shown under the panel so it's clear what a tap answers.
  const openQuest = quests.find((q) => done[q] === undefined) ?? null;

  // The full lab's guess, before the last find: what runs out with too much
  // open. It shows until the RAM is found, then says whether they called it.
  // A guess that wasn't made isn't offered late. The teaser skips it.
  const predicting = !challenge && !teaser;
  const ramFound = done.ram !== undefined;
  const answer = ramFound ? COPY.predict.answer : null;
  const predict =
    predicting && (!ramFound || guess) ? (
      <PredictCard
        palette={palette}
        question={COPY.predict.question[device]}
        options={PREDICT_OPTIONS}
        picked={guess}
        onPick={setGuess}
        answer={answer}
        explain={COPY.predict.explain[device]}
      />
    ) : null;
  const questLine = challenge ? null : openQuest ? (
    <p className="text-sm leading-relaxed" style={{ color: palette.muted }}>
      {exploded ? (
        <>
          <span className="font-semibold" style={{ color: palette.signal }}>
            {COPY.quest.label}
          </span>
          <span style={{ color: palette.text }}>{COPY.tasks[openQuest]}</span>
        </>
      ) : (
        teaser ? COPY.teaser.closed : COPY.quest.closed
      )}
    </p>
  ) : (
    <p className="text-sm leading-relaxed" style={{ color: palette.muted }}>
      {teaser ? COPY.teaser.allFound : COPY.quest.allFound}
    </p>
  );

  const specPanel = !challenge && !teaser ? (
    <div className="rounded-xl border p-3" style={{ borderColor: palette.line }}>
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {COPY.spec.title}
      </p>
      <p className="mt-0.5 text-xs" style={{ color: palette.muted }}>
        {COPY.spec.hint}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {set.specLine.map((s) => {
          const on = spec === s.text;
          return (
            <button
              key={s.text}
              type="button"
              aria-pressed={on}
              onClick={() => onSpec(s.text, s.part)}
              className="rounded-md border px-2 py-1 text-xs font-semibold tabular-nums"
              style={
                on
                  ? { background: palette.signal, borderColor: palette.signal, color: palette.bg }
                  : { borderColor: palette.line, color: palette.text }
              }
            >
              {s.text}
            </button>
          );
        })}
      </div>
      {specItem && (
        <p className="mt-2 text-sm leading-relaxed" style={{ color: palette.muted }}>
          <span className="font-semibold" style={{ color: palette.signal }}>
            {partById(set, specItem.part)?.name}.{" "}
          </span>
          {specItem.means}
        </p>
      )}
    </div>
  ) : null;

  const task = (id: string, label: string, extra?: string | null): SceneTask => ({
    id,
    label,
    done: done[id] !== undefined,
    proof: done[id] === undefined ? undefined : [done[id], extra].filter(Boolean).join(" "),
  });
  const predictLine = predictionProof(PREDICT_OPTIONS, guess, answer);
  const tasks: SceneTask[] = challenge
    ? []
    : [
        ...(teaser ? [task("explode", COPY.teaser.explode)] : []),
        ...quests.map((q) => task(q, COPY.tasks[q], q === "ram" && predicting ? predictLine : null)),
      ];

  const toolbar = !challenge ? (
    <>
      <SceneButton palette={palette} active={exploded} aria-pressed={exploded} onClick={toggleExplode}>
        {exploded ? <Shrink className="h-4 w-4" aria-hidden /> : <Expand className="h-4 w-4" aria-hidden />}
        {exploded ? COPY.toolbar.close : teaser ? COPY.teaser.explode : COPY.toolbar.explode}
      </SceneButton>
      <span className="ml-auto hidden text-xs sm:inline" style={{ color: palette.muted }}>
        {COPY.toolbar.hint}
      </span>
    </>
  ) : undefined;

  const viewProps: ComputerViewProps = {
    set,
    exploded,
    selected: running ? null : selected,
    highlight: running ? null : highlight,
    named: challenge || !openQuest ? null : Object.keys(revealed),
    challenge: challenge ? { phase, placed, pending, flash } : null,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onPart,
    onSlot,
    onMiss,
  };

  const hint = running
    ? pendingPart
      ? COPY.hint.holding(pendingPart.called)
      : COPY.hint.bench
    : challenge
      ? phase === "won"
        ? COPY.hint.won
        : COPY.hint.ready
      : specItem
        ? COPY.hint.spec(specItem.text, partById(set, specItem.part)?.name ?? "")
        : selectedPart
          ? selectedPart.name
          : exploded && openQuest
            ? COPY.tasks[openQuest]
            : COPY.hint.explore;

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={set.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={
        <>
          {predict}
          {panel}
          {questLine}
          {specPanel}
        </>
      }
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Computer3D {...viewProps} />
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3">
            {/* data-stage-hud: the stage keeps labels (and its framing) clear of this chip. */}
            <span
              data-stage-hud
              className="inline-block rounded-lg border px-2.5 py-1.5 text-xs font-semibold backdrop-blur-md"
              style={{ borderColor: palette.line, background: "rgba(0,0,0,0.55)", color: palette.text }}
            >
              {hint}
            </span>
          </div>
        </>
      ) : (
        <ComputerFlat {...viewProps} />
      )}
    </SceneFrame>
  );
}
