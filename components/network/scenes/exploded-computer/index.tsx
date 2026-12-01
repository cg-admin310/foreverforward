"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Play, RotateCcw, Shrink, Expand, Timer } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, SceneLoading, useSceneView, wallClock, type SceneTask } from "../shared";
import type { SceneProps } from "../theme";
import { SETS, loose, partById, readyToPlace, tryPlace, type Device, type DeviceSet } from "./model";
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

export interface ComputerViewProps {
  set: DeviceSet;
  exploded: boolean;
  selected: string | null;
  highlight: string | null;
  challenge: ChallengeState | null;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onPart: (id: string) => void;
  onSlot: (id: string) => void;
  onMiss: () => void;
}

type Note = { tone: "ok" | "bad"; text: string };

export default function ExplodedComputerScene({ config, brand, palette, onEvent }: SceneProps) {
  const device: Device = config?.device === "phone" ? "phone" : "laptop";
  const challenge = config?.challenge === true;
  const set = SETS[device];
  const { view, setView, support } = useSceneView();

  const [exploded, setExploded] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [spec, setSpec] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});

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
  const doneRef = useRef<Record<string, boolean>>({});
  const eventRef = useRef(onEvent);
  useEffect(() => {
    eventRef.current = onEvent;
  }, [onEvent]);
  const mark = useCallback((id: string) => {
    if (doneRef.current[id]) return;
    doneRef.current = { ...doneRef.current, [id]: true };
    setDone(doneRef.current);
    eventRef.current?.({ type: "task", id });
  }, []);

  const toggleExplode = () => {
    const next = !exploded;
    setExploded(next);
    if (next) mark("explode");
  };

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
    const next = selected === id ? null : id;
    setSelected(next);
    setSpec(null);
    if (!next) return;
    const role = partById(set, next)?.role;
    if (role) mark(role);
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
    if (running) {
      setPending(null);
      return;
    }
    setSelected(null);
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
        <p>{COPY.challenge.readyOrder}</p>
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
        <p>{COPY.challenge.won}</p>
        <div className="pt-1">
          <SceneButton palette={palette} onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.again}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (selectedPart) {
    panel = (
      <PanelText palette={palette} title={selectedPart.name}>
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

  const specPanel = !challenge ? (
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
              onClick={() => {
                setSpec(on ? null : s.text);
                setSelected(null);
              }}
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

  const tasks: SceneTask[] = challenge
    ? []
    : [
        { id: "explode", label: COPY.tasks.explode, done: !!done.explode },
        { id: "ram", label: COPY.tasks.ram, done: !!done.ram },
        { id: "storage", label: COPY.tasks.storage, done: !!done.storage },
        { id: "cpu", label: COPY.tasks.cpu, done: !!done.cpu },
      ];

  const toolbar = !challenge ? (
    <>
      <SceneButton palette={palette} active={exploded} aria-pressed={exploded} onClick={toggleExplode}>
        {exploded ? <Shrink className="h-4 w-4" aria-hidden /> : <Expand className="h-4 w-4" aria-hidden />}
        {exploded ? COPY.toolbar.close : COPY.toolbar.explode}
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
      : selectedPart
        ? selectedPart.name
        : specItem
          ? COPY.hint.spec(specItem.text, partById(set, specItem.part)?.name ?? "")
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
          {panel}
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
          <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
            <span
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
