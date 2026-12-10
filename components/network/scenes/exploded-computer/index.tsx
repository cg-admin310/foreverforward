"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Play, Shrink, Expand } from "lucide-react";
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
import {
  SETS,
  loose,
  partById,
  readyToPlace,
  rebuildRound,
  tryPlace,
  type Device,
  type DeviceSet,
  type Role,
} from "./model";
import { ComputerFlat } from "./view-flat";
import { COPY, SHARE, WHAT } from "./copy";

const Computer3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export type Phase = ChallengePhase;

export interface ChallengeState {
  phase: Phase;
  placed: string[];
  pending: string | null;
  flash: string | null;
  /** This round's bench: the loose parts in the order they lie on it. */
  bench: string[];
  /**
   * After a hint: the outline the held part belongs in, or (with nothing in
   * hand) a part on the bench that can go in now. The views glow it.
   */
  hint: string | null;
}

/**
 * A find: a part's role, "power" (the battery or power supply) or "heat" (any
 * cooling part). Each is also a task id. The full lab asks three, in this
 * order, ending on the one people mix up (memory, not storage, is what runs
 * out with too much open); the 60-second teaser that opens Tech Ready Youth
 * (`config.teaser`) pops it open and asks two. The gaming PC (Press Start)
 * asks three gaming problems instead, ending on the graphics card, whose guess
 * is the RAM-or-VRAM mix-up.
 */
type Quest = "cpu" | "ram" | "storage" | "gpu" | "power" | "heat";
const QUESTS: Quest[] = ["cpu", "storage", "ram"];
const TEASER_QUESTS: Quest[] = ["power", "cpu"];
const DESKTOP_QUESTS: Quest[] = ["storage", "heat", "gpu"];
const answers = (quest: Quest, part: { id: string; role?: Role }) =>
  quest === "power" ? part.id === "battery" || part.role === "power" : quest === "heat" ? part.role === "cooling" : part.role === quest;
/** Wrong taps on one find before the answer starts glowing by itself. */
const AUTO_HINT_AFTER = 3;

const PREDICT_OPTIONS = [...COPY.predict.options];
const DESKTOP_PREDICT_OPTIONS = [...COPY.desktop.predict.options];

/** The proof line for a find, in the words of the device it was found in. */
function proofOf(device: Device, quest: Quest, called: string, noun: string, tries: string, proving: boolean): string {
  if (device === "desktop" && (quest === "storage" || quest === "heat" || quest === "gpu")) {
    return proving ? COPY.desktop.proofs.prove[quest](called, tries) : COPY.desktop.proofs[quest](called, tries);
  }
  if (quest === "heat" || quest === "gpu") return "";
  if (proving) return COPY.proofs.prove[quest](called, tries);
  return quest === "ram" ? COPY.proofs.ram(called, tries) : COPY.proofs[quest](called, noun, tries);
}

/** What the stage says when a find is answered. */
function rightOf(device: Device, quest: Quest, noun: string): string {
  if (device === "desktop" && (quest === "storage" || quest === "heat" || quest === "gpu")) return COPY.desktop.right[quest];
  if (quest === "heat" || quest === "gpu") return "";
  return COPY.quest.right[quest](noun);
}

export interface ComputerViewProps {
  set: DeviceSet;
  exploded: boolean;
  selected: string | null;
  highlight: string | null;
  /**
   * The parts whose names may show, or null for all of them. While the finds
   * are open, a part is only named once it's been tapped (or pulled out from
   * the spec sheet), so the answers aren't printed on screen. Both views
   * follow it; the Diagram still gives every unnamed part an accessible name
   * ("Part 3, not yet identified").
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

export default function ExplodedComputerScene({ config, brand, palette, onEvent }: SceneProps) {
  const device: Device = config?.device === "phone" ? "phone" : config?.device === "desktop" ? "desktop" : "laptop";
  const desktop = device === "desktop";
  const challenge = config?.challenge === true;
  // A short first taste: pop it open, find two parts, no spec sheet.
  const teaser = !challenge && config?.teaser === true;
  const quests = teaser ? TEASER_QUESTS : desktop ? DESKTOP_QUESTS : QUESTS;
  // The find the guess comes before: memory on a laptop or phone, the graphics card on a gaming PC.
  const guessQuest: Quest = desktop ? "gpu" : "ram";
  const predictOptions = desktop ? DESKTOP_PREDICT_OPTIONS : PREDICT_OPTIONS;
  const set = SETS[device];
  const { view, setView, support } = useSceneView();

  const [exploded, setExploded] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [spec, setSpec] = useState<string | null>(null);
  // Each finished task, with its proof line in the values the learner had then.
  const [done, setDone] = useState<Record<string, string>>({});
  // Other parts tried for the find that's open, for the proof ("after checking 2 other parts").
  const [tried, setTried] = useState<string[]>([]);
  // Every wrong tap on the open find, repeats included: three turns the hint on.
  const [wrongs, setWrongs] = useState(0);
  // The answer glowing after "Show me" or three wrong taps, and whether this find used it.
  const [glow, setGlow] = useState<string | null>(null);
  const [hinted, setHinted] = useState(false);
  // The last wrong tap, so a second tap on it puts it down instead of counting again.
  const [lastWrong, setLastWrong] = useState<string | null>(null);
  const [guess, setGuess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const said = useRef(0);
  // "I know this. Prove it": the finds back to back, no names, no hints.
  const [proving, setProving] = useState(false);
  const [proved, setProved] = useState(false);

  const say = useCallback((tone: SceneNotice["tone"], text: string) => {
    said.current += 1;
    setNotice({ id: said.current, tone, text });
  }, []);

  // Challenge: the shared clock and rules, and this lab's own puzzle.
  const game = useChallenge(onEvent);
  const phase = game.phase;
  // Each round lays the bench out in a new order and leaves a different part in.
  const round = useMemo(() => rebuildRound(set, Math.max(1, game.round)), [set, game.round]);
  const [placed, setPlaced] = useState<string[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [hintOn, setHintOn] = useState(false);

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
    setLastWrong(null);
    // Only the teaser lists popping it open; the full lab starts at the finds.
    if (next && teaser) mark("explode", COPY.proofs.explode(set.noun, set.parts.length));
  };

  const reveal = (id: string) => setRevealed((r) => (r[id] ? r : { ...r, [id]: true }));

  const running = challenge && phase === "running";
  // The find that's open: a tap on a pulled-apart part answers it.
  const openQuest = quests.find((q) => done[q] === undefined) ?? null;
  const answerOf = (q: Quest) => set.parts.find((p) => answers(q, p))?.id ?? null;

  // The full lab's guess, asked just before the memory find: what runs out
  // with too much open (on a gaming PC, before the graphics card: RAM or
  // VRAM). The teaser and the prove-it round skip it.
  const predicting = !challenge && !teaser && !proved;
  const guessFound = done[guessQuest] !== undefined;
  const askGuess = predicting && exploded && (openQuest === guessQuest || guessFound);

  const resetFind = () => {
    setTried([]);
    setWrongs(0);
    setGlow(null);
    setHinted(false);
    setLastWrong(null);
  };

  const onPart = (id: string) => {
    if (running) {
      if (placed.includes(id)) {
        const p = partById(set, id);
        if (p) say("info", COPY.challenge.alreadyIn(p.called));
        return;
      }
      setPending(pending === id ? null : id);
      return;
    }
    // Before the clock starts (and after a win) the device is shown, not
    // explored: the panel keeps the challenge's instructions and its Start
    // button, so parts aren't selectable then. The views don't offer them.
    if (challenge) return;
    const part = partById(set, id);
    if (!part) return;
    setSpec(null);
    if (!proving) reveal(id);
    // Once it's pulled apart, the finds are asked one at a time, and a tap is
    // an answer to the one that's open. Only the right part ticks it; any
    // other part gets a verdict on the stage saying what it is.
    const quest = exploded ? openQuest : null;
    if (quest) {
      if (answers(quest, part)) {
        const tries = COPY.proofs.tries(tried.length);
        const proof = proofOf(device, quest, part.called, set.noun, tries, proving) + (!proving && hinted ? COPY.proofs.hinted : "");
        mark(quest, proof);
        reveal(id);
        resetFind();
        setSelected(id);
        say("ok", rightOf(device, quest, set.noun));
        if (proving && quests.every((q) => q === quest || doneRef.current[q] !== undefined)) setProving(false);
        return;
      }
      // A second tap on the part just tried puts it down.
      if (lastWrong === id && selected === id) {
        setSelected(null);
        setLastWrong(null);
        return;
      }
      setSelected(proving ? null : id);
      setLastWrong(id);
      setTried((t) => (t.includes(id) ? t : [...t, id]));
      const n = wrongs + 1;
      setWrongs(n);
      // On a gaming PC, the mix-ups the course warns about get the coaching line.
      const coach = desktop ? COPY.desktop.miss[`${quest}:${id}`] : undefined;
      const miss = coach ?? COPY.quest.miss(WHAT[`${device}:${id}`] ?? `the ${part.called}`);
      if (!proving && n >= AUTO_HINT_AFTER && !glow) {
        setGlow(answerOf(quest));
        setHinted(true);
        say("wrong", `${miss} ${COPY.quest.autoHint}`);
      } else {
        say("wrong", miss);
      }
      cue("wrong");
      return;
    }
    setSelected(selected === id ? null : id);
  };

  // A number on the spec sheet: pull the device apart if it's closed, so the
  // part the number describes can be seen, then select that part. This names
  // the part but doesn't answer a find; that still takes a tap on the part.
  const onSpec = (text: string, partId: string) => {
    if (spec === text) {
      setSpec(null);
      setSelected(null);
      return;
    }
    if (!exploded) {
      setExploded(true);
      if (teaser) mark("explode", COPY.proofs.explode(set.noun, set.parts.length));
    }
    setSpec(text);
    setSelected(partId);
    setLastWrong(null);
    reveal(partId);
  };

  const onSlot = (slotId: string) => {
    if (!running) return;
    const slot = partById(set, slotId);
    if (!slot) return;
    if (!pending) {
      say("info", COPY.challenge.slotFirst(slot.clue.toLowerCase()));
      return;
    }
    const result = tryPlace(set, pending, slotId, placed);
    if (!result.ok) {
      setFlash(slotId);
      say("wrong", result.reason);
      // The wrong outline costs time. The right outline too early doesn't:
      // it's the right spot, and the note says what has to go in first.
      if (result.kind === "slot") game.wrong();
      return;
    }
    const nextPlaced = [...placed, pending];
    const part = partById(set, pending);
    setPlaced(nextPlaced);
    setPending(null);
    setFlash(null);
    if (loose(set).every((p) => nextPlaced.includes(p.id))) {
      setNotice(null);
      game.win();
      return;
    }
    cue("right");
    if (part) say("ok", COPY.challenge.placed(part.called, part.job));
  };

  // A new round: the shared clock starts, and the bench is laid out fresh.
  const startChallenge = () => {
    setPlaced(rebuildRound(set, game.round + 1).start);
    setPending(null);
    setFlash(null);
    setNotice(null);
    setSelected(null);
    setHintOn(false);
    game.start();
  };

  const onMiss = () => {
    // A missed tap during the rebuild keeps the part in hand: tapping the
    // part again is how it's put down.
    if (running) return;
    setSelected(null);
    setSpec(null);
    setLastWrong(null);
  };

  const startProve = () => {
    setProving(true);
    setProved(true);
    setExploded(true);
    setSelected(null);
    setSpec(null);
    resetFind();
    say("info", COPY.prove.start);
  };

  const showMe = () => {
    if (challenge) return;
    if (!exploded) return say("info", COPY.quest.openFirst);
    if (openQuest === guessQuest && askGuess && !guess) return say("info", COPY.quest.guessFirst);
    if (openQuest) {
      setGlow(answerOf(openQuest));
      setHinted(true);
      setSelected(null);
      setSpec(null);
      return say("info", COPY.quest.showMe);
    }
    say("info", COPY.prompt.done);
  };

  const selectedPart = selected ? partById(set, selected) : null;
  const specItem = spec ? set.specLine.find((s) => s.text === spec) ?? null : null;
  const highlight = specItem?.part ?? (openQuest ? glow : null);
  const pendingPart = pending ? partById(set, pending) : null;
  const total = loose(set).length;
  const inCount = loose(set).filter((p) => placed.includes(p.id)).length;
  const leftInPart = partById(set, round.leftIn);

  // The hint, once taken: the outline the held part belongs in, or with
  // nothing in hand, the first part on the bench that can go in now.
  const benchNext = running ? round.bench.find((id) => readyToPlace(set, placed).some((p) => p.id === id)) ?? null : null;
  const hintTarget = running && hintOn ? (pending ?? benchNext) : null;
  const hintPart = hintTarget ? partById(set, hintTarget) : null;

  let panel: React.ReactNode;
  if (challenge) {
    panel = (
      <ChallengePanel
        palette={palette}
        challenge={{ ...game, start: startChallenge }}
        title={COPY.challenge.readyTitle(set.noun)}
        rules={
          <>
            <p>{COPY.challenge.readyHow}</p>
            <p>{COPY.challenge.readyOrder(set.noun)}</p>
          </>
        }
        running={
          <PanelText palette={palette} title={COPY.challenge.runningTitle}>
            <p>{COPY.challenge.count(inCount, total)}</p>
            {leftInPart && <p>{COPY.challenge.leftIn(leftInPart.called)}</p>}
            <p style={{ color: palette.text }}>
              {pendingPart ? COPY.challenge.holding(pendingPart.called) : COPY.challenge.pickFirst}
            </p>
            {hintPart && (
              <p style={{ color: palette.signal }}>
                {pending ? COPY.challenge.hintSlot(hintPart.called) : COPY.challenge.hintPick(hintPart.called)}
              </p>
            )}
          </PanelText>
        }
        wonBody={<p>{COPY.challenge.won(set.noun, total - (leftInPart ? 1 : 0))}</p>}
        failedBody={<p>{desktop ? COPY.desktop.failed(inCount, total) : COPY.challenge.failed(inCount, total)}</p>}
        onHint={() => setHintOn(true)}
      />
    );
  } else if (selectedPart && !proving) {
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

  const answer = guessFound ? (desktop ? COPY.desktop.predict.answer : COPY.predict.answer) : null;
  const predict = askGuess ? (
    <PredictCard
      palette={palette}
      question={device === "desktop" ? COPY.desktop.predict.question : COPY.predict.question[device]}
      options={predictOptions}
      picked={guess}
      onPick={setGuess}
      answer={answer}
      explain={device === "desktop" ? COPY.desktop.predict.explain : COPY.predict.explain[device]}
      missed={guessFound && !guess}
    />
  ) : null;

  const taskLabel = (q: Quest): string => {
    if (desktop && (q === "storage" || q === "heat" || q === "gpu")) return COPY.desktop.tasks[q];
    if (q === "heat" || q === "gpu") return q;
    return q === "ram" && device === "phone" ? COPY.phoneTasks.ram : COPY.tasks[q];
  };

  const questLine = challenge ? null : !openQuest ? (
    <p className="text-sm leading-relaxed" style={{ color: palette.muted }}>
      {teaser ? COPY.teaser.allFound : COPY.quest.allFound}
    </p>
  ) : !exploded ? (
    <p className="text-sm leading-relaxed" style={{ color: palette.muted }}>
      {teaser ? COPY.teaser.closed : COPY.quest.closed}
    </p>
  ) : null;

  const specPanel = !challenge && !teaser && !proving ? (
    <div className="rounded-xl border p-3" style={{ borderColor: palette.line }}>
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {COPY.spec.title}
      </p>
      <p className="mt-0.5 text-[13px]" style={{ color: palette.muted }}>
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
              className="min-h-9 rounded-md border px-2.5 py-1 text-[13px] font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 [@media(pointer:coarse)]:min-h-11"
              style={
                on
                  ? { background: palette.signal, borderColor: palette.signal, color: palette.bg, outlineColor: palette.signal }
                  : { borderColor: palette.line, color: palette.text, outlineColor: palette.signal }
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
  const predictLine = predictionProof(predictOptions, guess, answer);
  const tasks: SceneTask[] = challenge
    ? []
    : [
        ...(teaser ? [task("explode", COPY.teaser.explode)] : []),
        ...quests.map((q) => task(q, taskLabel(q), q === guessQuest && predicting ? predictLine : null)),
      ];

  // The step's main button sits on the stage: pull it apart (or put it back),
  // or in the challenge, start a round.
  const actions = challenge ? (
    phase !== "running" ? (
      <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
        <Play className="h-4 w-4" aria-hidden />
        {COPY.challenge.start}
      </SceneButton>
    ) : null
  ) : (
    <SceneButton palette={palette} tone={exploded ? "default" : "primary"} active={false} aria-pressed={exploded} onClick={toggleExplode} disabled={proving && exploded}>
      {exploded ? <Shrink className="h-4 w-4" aria-hidden /> : <Expand className="h-4 w-4" aria-hidden />}
      {exploded ? COPY.toolbar.close : teaser ? COPY.teaser.explode : COPY.toolbar.explode}
    </SceneButton>
  );

  const viewProps: ComputerViewProps = {
    set,
    exploded,
    selected: running ? null : selected,
    highlight: running ? null : highlight,
    named: challenge || !openQuest ? null : proving ? [] : Object.keys(revealed),
    challenge: challenge ? { phase, placed, pending, flash, bench: round.bench, hint: hintTarget } : null,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onPart,
    onSlot,
    onMiss,
  };

  const prompt = running
    ? pendingPart
      ? COPY.hint.holding(pendingPart.called)
      : COPY.hint.bench
    : challenge
      ? phase === "won"
        ? COPY.hint.won
        : phase === "failed"
          ? COPY.hint.failed
          : COPY.hint.ready
      : proving
        ? COPY.prove.start
        : !exploded
          ? openQuest
            ? COPY.prompt.open
            : COPY.hint.explore
          : specItem
            ? COPY.hint.spec(specItem.text, partById(set, specItem.part)?.name ?? "")
            : openQuest === guessQuest && askGuess && !guess
              ? COPY.prompt.guess
              : openQuest
                ? taskLabel(openQuest)
                : COPY.prompt.done;

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={set.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      why={challenge ? undefined : desktop ? COPY.desktop.why : COPY.why}
      prompt={prompt}
      predict={predict}
      notice={notice}
      actions={actions}
      hint={challenge || proving ? null : { onShow: showMe }}
      takeaway={desktop ? COPY.desktop.takeaway : COPY.takeaway}
      proveIt={challenge ? null : { onStart: startProve }}
      panel={
        <>
          {panel}
          {questLine}
          {specPanel}
        </>
      }
      tasks={tasks}
      share={{ headline: teaser ? SHARE.teaser : desktop ? SHARE.desktop : SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Computer3D {...viewProps} />
          {challenge && <ChallengeHud palette={palette} challenge={game} onHint={() => setHintOn(true)} />}
        </>
      ) : (
        <>
          <ComputerFlat {...viewProps} />
          {challenge && <ChallengeHud palette={palette} challenge={game} onHint={() => setHintOn(true)} />}
        </>
      )}
    </SceneFrame>
  );
}
