"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Box, Check, FastForward, Layers, Printer, RotateCcw, Timer, X } from "lucide-react";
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
import { ChallengeHud, ChallengePanel, useChallenge, type Challenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { COPY, TAKEAWAY, WHY } from "./copy";
import {
  ARCH_FAIL_Z,
  DEFAULT_SETTINGS,
  INFILLS,
  LAYER_HEIGHTS,
  OBJECT_IDS,
  QUALITY,
  STRENGTH,
  bandOfLayer,
  bandSize,
  challengeGoal,
  estimate,
  failBand,
  formatGrams,
  formatMeters,
  formatTime,
  initialsOf,
  jobById,
  layerCount,
  makeObjects,
  meetsGoal,
  printSeconds,
  sliceBands,
  toolpath,
  usesSupports,
  willSag,
  type Band,
  type Infill,
  type ObjectId,
  type PartId,
  type PrintObject,
  type Settings,
  type Stage,
  type Toolpath,
} from "./model";
import { LayerSlider, PartCard, PrintBar, PrinterFlat, TopView } from "./view-flat";
import { lookFrom, type PrinterLook } from "./look";

const Printer3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export type PrintStatus = "idle" | "running" | "done";
type Change = "layerHeight" | "infill" | "supports" | null;

export interface PrinterViewProps {
  object: PrintObject;
  settings: Settings;
  stage: Stage;
  bands: Band[];
  layers: number;
  /** The layer picked on the slider (0-based). */
  layer: number;
  selBand: number;
  /** The path on show: the picked layer, or the layer being printed. */
  path: Toolpath;
  /** How much of that path is drawn, 0 to 1. */
  pathFrac: number;
  /** Bands finished, with a fraction for the one in progress. Pushed as each band starts (in 3D). */
  progress: number;
  /** The same, ahead of `progress`: updated every frame, for the frame loop and the progress bar. */
  live: React.RefObject<number>;
  status: PrintStatus;
  sag: boolean;
  failAt: number;
  /** Real print time divided by the time it takes on screen. */
  speedUp: number;
  estimateSeconds: number;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onLayer: (layer: number) => void;
  /** The printer part whose card is open. */
  part: PartId | null;
  /** The part under the pointer or holding keyboard focus, shared by both views. */
  hoverPart: PartId | null;
  /** Opens a part's card, or closes it if it's already open. */
  onPart: (id: PartId) => void;
  onHoverPart: (id: PartId, on: boolean) => void;
  /** Which printer to show: the open bed-slinger, or a sponsor's enclosed model. */
  look: PrinterLook;
}

export default function Printer3DScene({ config, brand, palette, onEvent }: SceneProps) {
  const challengeMode = config?.challenge === true;
  const objectsConfig = config?.objects;
  const objects = useMemo(() => makeObjects(initialsOf(brand.name)), [brand.name]);
  // Which printer to show (cheap to work out, so it isn't memoized).
  const look = lookFrom({ printer: config?.printer }, brand);
  const allowed = useMemo<ObjectId[]>(() => {
    const list = Array.isArray(objectsConfig)
      ? (objectsConfig as unknown[]).filter((x): x is ObjectId => OBJECT_IDS.includes(x as ObjectId))
      : [];
    return list.length ? list : OBJECT_IDS;
  }, [objectsConfig]);
  // The challenge: the shared clock and rules, and a different print job each round.
  const challenge = useChallenge(onEvent);
  const goal = useMemo(() => challengeGoal(objects, challenge.round), [objects, challenge.round]);
  const job = COPY.challenge.jobs[goal.id];
  // The strength this job needs, by name (the lowest infill that gives it).
  const needStrength = STRENGTH[INFILLS.find((v) => STRENGTH[v].score >= goal.minStrength) ?? 100];
  const { view, setView, support } = useSceneView();
  // The loop reads the view it's drawing for through a ref: it outlives the render that started it.
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  // On a phone the stage is small: its overlays start folded.
  const [phone] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches);
  const [topOpen, setTopOpen] = useState<boolean | null>(null);
  const showTop = topOpen ?? !phone;

  // "I know this. Prove it": one rush job, no clock: strength, finish and time together.
  const [proving, setProving] = useState(false);

  const [objectId, setObjectId] = useState<ObjectId>(() =>
    allowed.includes(config?.start as ObjectId) ? (config?.start as ObjectId) : allowed[0]
  );
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  // The arch's guess (will it sag?), and whether an arch print has finished: the reveal.
  const [guess, setGuess] = useState<string | null>(null);
  const [archPrinted, setArchPrinted] = useState(false);
  // An arch print sagged on the way to the clean one, for the proof.
  const [sawSag, setSawSag] = useState(false);
  // The last task's result in a few big words, for the card a learner can show someone.
  const [share, setShare] = useState<{ headline: string; detail: string } | null>(null);
  const [stage, setStage] = useState<Stage>("model");
  /** Null means the top layer. */
  const [layer, setLayer] = useState<number | null>(null);
  const [status, setStatus] = useState<PrintStatus>("idle");
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const [lastChange, setLastChange] = useState<Change>(null);
  // Each finished task, with its proof line in the values the learner had then.
  const [done, setDone] = useState<Record<string, string>>({});
  const [part, setPart] = useState<PartId | null>(null);
  const [hoverPart, setHoverPart] = useState<PartId | null>(null);

  // Challenge: what was wrong with the last settings sent, and the round a hint was taken in.
  const [note, setNote] = useState<string | null>(null);
  /** The verdict on the stage. */
  const [notice, setNoticeState] = useState<SceneNotice | null>(null);
  const noticeId = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => setNoticeState({ id: ++noticeId.current, tone, text });
  /** The last finished print outside the challenge, to compare the next one against. */
  const [lastPrint, setLastPrint] = useState<{
    object: ObjectId;
    infill: Infill;
    layerHeight: Settings["layerHeight"];
    supports: boolean;
    seconds: number;
    grams: number;
  } | null>(null);
  /** The setting "Show me" points at, outside the challenge. */
  const [pointAt, setPointAt] = useState<{ what: Exclude<Change, null>; value: number | boolean } | null>(null);
  const [hintRound, setHintRound] = useState(-1);
  const phase = challenge.phase;

  const hasArch = !challengeMode && allowed.includes("arch");
  // The prove-it job: the arch's sturdy job when the arch is on offer (it covers every task), else a gear or what there is.
  const proveGoal = useMemo(
    () =>
      jobById(
        objects,
        allowed.includes("arch") ? "archSturdy" : allowed.includes("gear") ? "gearRush" : allowed.includes("stand") ? "stand" : "keychain"
      ),
    [objects, allowed]
  );
  const activeId: ObjectId = challengeMode ? goal.object : proving ? proveGoal.object : objectId;
  const obj = objects[activeId];
  const bands = useMemo(() => sliceBands(obj, settings), [obj, settings]);
  const B = bands.length;
  const layers = layerCount(obj, settings.layerHeight);
  const selLayer = layer === null ? layers - 1 : Math.max(0, Math.min(layer, layers - 1));
  const selBand = bandOfLayer(obj, selLayer);
  const est = useMemo(() => estimate(obj, settings), [obj, settings]);
  const sag = willSag(obj, settings);
  const failAt = sag ? failBand(bands) : -1;
  const curBand = Math.max(0, Math.min(B - 1, Math.floor(progress)));
  const pathLayer = stage === "printer" ? bands[curBand].lastLayer : selLayer;
  const path = useMemo(() => toolpath(obj, settings, pathLayer), [obj, settings, pathLayer]);
  const pathFrac = stage === "printer" ? (status === "running" ? progress - Math.floor(progress) : status === "done" ? 1 : 0) : 1;

  /** Ticks a task. True if it wasn't done before (the checklist then plays its own tone). */
  const mark = (id: string, proof: string) => {
    if (done[id] !== undefined) return false;
    setDone((d) => ({ ...d, [id]: proof }));
    onEvent?.({ type: "task", id });
    return true;
  };

  // The arch's slice and print wait for a guess, so the slicer's red overhang
  // and the sagging print are something to check the guess against.
  const archWaits = hasArch && !proving && activeId === "arch" && !guess && !archPrinted;

  /** What a finished print proves: tasks tick here, on the result, never on a setting. */
  const printProofs = () => {
    if (challengeMode || proving) return;
    const time = formatTime(est.seconds);
    const plastic = formatGrams(est.grams);
    let ticked = mark("print", COPY.proofs.print(obj.short, layers, time, plastic));
    let verdict: { tone: SceneNotice["tone"]; text: string } = { tone: "ok", text: COPY.notice.printed(obj.short, time, plastic) };
    // Stronger is a comparison: the same object printed before, only the infill raised.
    const prev = lastPrint && lastPrint.object === obj.id ? lastPrint : null;
    if (prev && done.stronger === undefined) {
      if (settings.infill > prev.infill) {
        if (prev.layerHeight === settings.layerHeight && prev.supports === settings.supports) {
          ticked =
            mark(
              "stronger",
              COPY.proofs.strongerVs(
                obj.short,
                prev.infill,
                STRENGTH[prev.infill].mid,
                settings.infill,
                STRENGTH[settings.infill].mid,
                formatTime(prev.seconds),
                time,
                formatGrams(prev.grams),
                plastic
              )
            ) || ticked;
        } else verdict = { tone: "wrong", text: COPY.notice.fairTest };
      } else if (settings.infill < prev.infill) {
        verdict = { tone: "wrong", text: COPY.notice.notStronger };
      }
    }
    setLastPrint({
      object: obj.id,
      infill: settings.infill,
      layerHeight: settings.layerHeight,
      supports: settings.supports,
      seconds: est.seconds,
      grams: est.grams,
    });
    if (hasArch && obj.id === "arch") {
      // The first arch print is the prediction's answer: the prediction card sounds that one.
      const firstArch = !archPrinted;
      setArchPrinted(true);
      if (sag) {
        setSawSag(true);
        verdict = { tone: "wrong", text: COPY.notice.sagged };
        // A sagging arch after that is a wrong move.
        if (!firstArch && !ticked) cue("wrong");
      } else if (settings.supports) {
        const supportTime = formatTime(est.supportSeconds);
        const supportPlastic = formatGrams(est.supportGrams);
        const archTicked = mark(
          "arch",
          sawSag
            ? COPY.proofs.archSagged(Math.round(ARCH_FAIL_Z), supportTime, supportPlastic)
            : COPY.proofs.archClean(supportTime, supportPlastic)
        );
        if (archTicked) {
          setShare(
            sawSag
              ? { headline: COPY.share.sawSag, detail: COPY.share.sawSagDetail(Math.round(ARCH_FAIL_Z), supportTime) }
              : { headline: COPY.share.archClean, detail: COPY.share.archCleanDetail(supportTime, supportPlastic) }
          );
        }
        verdict = { tone: "ok", text: COPY.notice.clean };
        ticked = archTicked || ticked;
        // A clean arch, with nothing new to tick, still sounds right.
        if (!ticked) cue("right");
      }
    }
    if (!hasArch) {
      const base = estimate(obj, { ...DEFAULT_SETTINGS, supports: settings.supports });
      if (est.seconds < base.seconds - 30) {
        const was = formatTime(base.seconds);
        if (mark("faster", COPY.proofs.faster(obj.short, time, was, settings.layerHeight, settings.infill))) {
          setShare({ headline: COPY.share.faster(time), detail: COPY.share.fasterDetail(obj.short, was) });
        }
      }
    }
    say(verdict.tone, verdict.text);
  };

  /* -- Printing ------------------------------------------------------------ */

  const resetPrint = () => {
    progressRef.current = 0;
    setProgress(0);
    setStatus("idle");
  };

  const finishPrint = () => {
    progressRef.current = B;
    setProgress(B);
    setStatus("done");
    printProofs();
  };
  const onPrintFinished = useEffectEvent(finishPrint);

  const startPrint = () => {
    setStage("printer");
    if (support.reducedMotion) {
      finishPrint();
      return;
    }
    progressRef.current = 0;
    setProgress(0);
    setStatus("running");
  };

  const skipAhead = () => {
    const next = Math.floor(progressRef.current + Math.max(1, B / 4));
    if (next >= B) {
      finishPrint();
      return;
    }
    progressRef.current = next;
    setProgress(next);
  };

  // The sped-up print: a few bands a second. Every frame goes to the ref, which
  // the 3D view and the progress bar read on their own; React hears about it
  // as each band starts (and, for the diagram, about 30 times a second).
  useEffect(() => {
    if (status !== "running") return;
    let raf = 0;
    let last = performance.now();
    let painted = 0;
    let band = Math.floor(progressRef.current);
    const rate = B / printSeconds(B);
    const step = (now: number) => {
      // The first frame's timestamp can be earlier than `last`, so never step backwards.
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      progressRef.current = Math.min(B, progressRef.current + dt * rate);
      if (progressRef.current >= B) {
        onPrintFinished();
        return;
      }
      const nowBand = Math.floor(progressRef.current);
      if (nowBand !== band || (viewRef.current === "diagram" && now - painted > 33)) {
        band = nowBand;
        painted = now;
        setProgress(progressRef.current);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [status, B]);

  /* -- Parts of the printer ------------------------------------------------- */

  const onPart = (id: PartId) => {
    if (part === id) {
      setPart(null);
      return;
    }
    setPart(id);
  };
  const onHoverPart = (id: PartId, on: boolean) => setHoverPart((h) => (on ? id : h === id ? null : h));

  /* -- Settings ------------------------------------------------------------ */

  // Settings change only while a round runs. Once it's won they stay as they
  // were, so the panel keeps describing the print that won; a new round starts fresh.
  const settingsLocked = challengeMode && phase !== "running";

  const changeSettings = (patch: Partial<Settings>, what: Exclude<Change, null>) => {
    if (settingsLocked) return;
    const next = { ...settings, ...patch };
    if (patch.layerHeight && layer !== null) {
      // Stay at the same height on the part.
      setLayer(Math.max(0, Math.round(((selLayer + 0.5) * settings.layerHeight) / patch.layerHeight - 0.5)));
    }
    setSettings(next);
    setLastChange(what);
    setNote(null);
    setPointAt(null);
    resetPrint();
  };

  const chooseObject = (id: ObjectId) => {
    setObjectId(id);
    setProving(false);
    setPointAt(null);
    setLayer(null);
    setNote(null);
    setLastChange(null);
    setPart(null);
    resetPrint();
    // The arch opens on its model until there's a guess: its slice shows the answer.
    if (stage === "printer" || (hasArch && id === "arch" && !guess && !archPrinted)) setStage("model");
  };

  /** Sends the settings: a clear if they meet every need of this job, a wrong move if not. */
  const submit = () => {
    if (phase !== "running") return;
    const r = meetsGoal(obj, settings, goal);
    if (r.strong && r.smooth && r.held && r.fast) {
      setNote(null);
      challenge.win();
      startPrint();
      return;
    }
    const C = COPY.challenge;
    const problems: string[] = [];
    if (!r.strong) problems.push(C.tooWeak(settings.infill, STRENGTH[settings.infill].mid, needStrength.mid));
    if (!r.smooth) problems.push(C.tooRough(settings.layerHeight, goal.maxLayer));
    if (!r.held) problems.push(C.sags);
    if (!r.fast) problems.push(C.tooSlow(formatTime(r.estimate.seconds), formatTime(goal.limitSeconds)));
    setNote(problems.join(" "));
    say("wrong", problems.join(" "));
    challenge.wrong();
  };

  /** The prove-it job, sent: every need met ticks all three, each with what was shown. */
  const submitProve = () => {
    const r = meetsGoal(obj, settings, proveGoal);
    if (!(r.strong && r.smooth && r.held && r.fast)) {
      const C = COPY.challenge;
      const need = STRENGTH[INFILLS.find((v) => STRENGTH[v].score >= proveGoal.minStrength) ?? 100];
      const problems: string[] = [];
      if (!r.strong) problems.push(C.tooWeak(settings.infill, STRENGTH[settings.infill].mid, need.mid));
      if (!r.smooth) problems.push(C.tooRough(settings.layerHeight, proveGoal.maxLayer));
      if (!r.held) problems.push(C.sags);
      if (!r.fast) problems.push(C.tooSlow(formatTime(r.estimate.seconds), formatTime(proveGoal.limitSeconds)));
      setNote(problems.join(" "));
      say("wrong", problems.join(" "));
      cue("wrong");
      return;
    }
    setNote(null);
    const time = formatTime(r.estimate.seconds);
    const limit = formatTime(proveGoal.limitSeconds);
    mark("print", COPY.proofs.provePrint(obj.short, time, limit));
    mark("stronger", COPY.proofs.proveStronger(settings.infill, STRENGTH[settings.infill].mid, settings.layerHeight));
    if (hasArch) mark("arch", COPY.proofs.proveArch);
    else mark("faster", COPY.proofs.proveFaster(time, limit));
    say("ok", COPY.notice.proved);
    startPrint();
  };

  const startProving = () => {
    setProving(true);
    setSettings(DEFAULT_SETTINGS);
    setLastChange(null);
    setLayer(null);
    setNote(null);
    setPart(null);
    setPointAt(null);
    resetPrint();
    setStage("sliced");
    say("info", COPY.challenge.jobs[proveGoal.id].ask(formatTime(proveGoal.limitSeconds)));
  };

  const goStage = (next: Stage) => {
    if (next === "printer") {
      if (challengeMode && phase !== "won") {
        submit();
        return;
      }
      if (proving && status === "idle") {
        submitProve();
        return;
      }
      startPrint();
      return;
    }
    if (status === "running") resetPrint();
    setPart(null);
    setStage(next);
  };

  const onLayer = (n: number) => setLayer(n);

  /* -- Challenge ----------------------------------------------------------- */

  /** A new round: a new job, with the settings back where they start. */
  const startRound = () => {
    setSettings(DEFAULT_SETTINGS);
    setLastChange(null);
    setLayer(null);
    setNote(null);
    setPart(null);
    resetPrint();
    setStage("sliced");
    challenge.start();
  };
  // The panel's Start and New round buttons go through startRound.
  const roundChallenge: Challenge = { ...challenge, start: startRound };

  // The hint names one setting to change, toward the quickest settings that meet the job, and glows it.
  const hinting = challengeMode && hintRound === challenge.round && phase === "running";
  const hintTarget: Change = !hinting
    ? null
    : settings.layerHeight !== goal.best.layerHeight
      ? "layerHeight"
      : settings.infill !== goal.best.infill
        ? "infill"
        : goal.noSag && !settings.supports
          ? "supports"
          : null;
  const glowing = (what: Exclude<Change, null>, value: number | boolean) =>
    (hintTarget === what && goal.best[what] === value) || (pointAt?.what === what && pointAt.value === value);

  /* -- Panel --------------------------------------------------------------- */

  const g = bandSize(obj);
  const lh = settings.layerHeight;
  const strength = STRENGTH[settings.infill];
  const quality = QUALITY[lh];
  const check = challengeMode ? meetsGoal(obj, settings, goal) : null;
  const proveCheck = proving ? meetsGoal(obj, settings, proveGoal) : null;
  const takeHint = () => {
    setHintRound(challenge.round);
    const t =
      settings.layerHeight !== goal.best.layerHeight
        ? COPY.challenge.hintLayer(goal.best.layerHeight)
        : settings.infill !== goal.best.infill
          ? COPY.challenge.hintInfill(goal.best.infill)
          : goal.noSag && !settings.supports
            ? COPY.challenge.hintSupports
            : COPY.challenge.hintReady;
    say("info", t);
  };

  let title: string;
  let body: React.ReactNode;
  if (stage === "printer" && status === "done") {
    if (sag) {
      title = COPY.panel.sagTitle;
      body = (
        <>
          <p>{COPY.panel.sagBody(Math.round(ARCH_FAIL_Z))}</p>
          <p>{COPY.panel.sagFix}</p>
        </>
      );
    } else if (usesSupports(obj, settings)) {
      title = COPY.panel.cleanTitle;
      body = (
        <>
          <p>{COPY.panel.cleanBody}</p>
          <p>{COPY.panel.cleanCost(formatTime(est.supportSeconds), formatGrams(est.supportGrams))}</p>
        </>
      );
    } else {
      title = COPY.panel.doneTitle(obj.short);
      body = <p>{COPY.panel.doneBody(formatTime(est.seconds), formatGrams(est.grams))}</p>;
    }
  } else if (stage === "printer" && status === "running") {
    const sagging = sag && failAt >= 0 && curBand >= failAt;
    title = COPY.panel.printingTitle(obj.short);
    body = (
      <>
        <p>{COPY.panel.printingBody}</p>
        <p>{COPY.panel.printingMotion(lh)}</p>
        {sagging && <p style={{ color: palette.danger }}>{COPY.panel.printingSag}</p>}
      </>
    );
  } else if (stage === "printer") {
    title = COPY.panel.readyTitle;
    body = <p>{COPY.panel.readyBody}</p>;
  } else if (stage === "sliced") {
    title = COPY.panel.slicedTitle(layers, lh);
    body = (
      <>
        <p>{COPY.panel.slicedBody(obj.short, layers)}</p>
        <p>{g > 1 ? COPY.panel.slicedGrouped(g) : COPY.panel.slicedSingle}</p>
        {sag && <p style={{ color: palette.danger }}>{COPY.panel.slicedSag}</p>}
        {settings.supports && obj.supports.length === 0 && <p>{COPY.panel.noSupportsNeeded(obj.short)}</p>}
      </>
    );
  } else {
    title = obj.name;
    body = (
      <>
        <p>{obj.blurb}</p>
        <p>{COPY.panel.modelHint}</p>
      </>
    );
  }

  const changeNote =
    lastChange === "layerHeight"
      ? quality.note
      : lastChange === "infill"
        ? strength.note
        : lastChange === "supports" && usesSupports(obj, settings)
          ? COPY.panel.supportsNote
          : null;

  const archAnswer = archPrinted ? COPY.predict.answer : null;
  // The guess before the arch is sliced or printed. A learner who proved it first never sees the arch's lesson here.
  const predict = hasArch && !proving && activeId === "arch" && (!archPrinted || guess) && (
    <PredictCard
      palette={palette}
      question={COPY.predict.question}
      options={COPY.predict.options}
      picked={guess}
      onPick={setGuess}
      answer={archAnswer}
      explain={COPY.predict.explain}
      missed={archPrinted && !guess}
    />
  );
  const panel = (
    <>
      {challengeMode ? (
        <ChallengePanel
          palette={palette}
          challenge={roundChallenge}
          title={job.title}
          rules={
            <>
              <p>{job.ask(formatTime(goal.limitSeconds))}</p>
              <p>{COPY.challenge.howTo}</p>
            </>
          }
          running={
            check && (
              <PanelText palette={palette} title={job.title}>
                <p>{job.ask(formatTime(goal.limitSeconds))}</p>
                <ul className="space-y-1">
                  {goal.minStrength > STRENGTH[10].score && (
                    <GoalRow palette={palette} ok={check.strong} text={COPY.challenge.goalStrong(needStrength.label, strength.mid)} />
                  )}
                  {goal.maxLayer < 0.3 && <GoalRow palette={palette} ok={check.smooth} text={COPY.challenge.goalFinish(goal.maxLayer, lh)} />}
                  {goal.noSag && <GoalRow palette={palette} ok={check.held} text={COPY.challenge.goalHeld(settings.supports)} />}
                  <GoalRow
                    palette={palette}
                    ok={check.fast}
                    text={COPY.challenge.goalFast(formatTime(goal.limitSeconds), formatTime(check.estimate.seconds))}
                  />
                </ul>
                {note && <p style={{ color: palette.danger }}>{note}</p>}
                {hinting && (
                  <p style={{ color: palette.signal }}>
                    {hintTarget === "layerHeight"
                      ? COPY.challenge.hintLayer(goal.best.layerHeight)
                      : hintTarget === "infill"
                        ? COPY.challenge.hintInfill(goal.best.infill)
                        : hintTarget === "supports"
                          ? COPY.challenge.hintSupports
                          : COPY.challenge.hintReady}
                  </p>
                )}
              </PanelText>
            )
          }
          wonBody={
            <>
              <p>
                {COPY.challenge.wonSent(
                  lh,
                  settings.infill,
                  usesSupports(obj, settings),
                  formatTime(est.seconds),
                  formatTime(goal.limitSeconds)
                )}
              </p>
              <p>{job.lesson}</p>
            </>
          }
          failedBody={
            <>
              <p>{job.trick}</p>
              <p>{COPY.challenge.lostNext}</p>
            </>
          }
          hintLabel={COPY.challenge.hint}
          onHint={takeHint}
        />
      ) : proving ? (
        <PanelText palette={palette} title={COPY.challenge.jobs[proveGoal.id].title}>
          <p>{COPY.challenge.jobs[proveGoal.id].ask(formatTime(proveGoal.limitSeconds))}</p>
          {proveCheck && (
            <ul className="space-y-1">
              {proveGoal.minStrength > STRENGTH[10].score && (
                <GoalRow
                  palette={palette}
                  ok={proveCheck.strong}
                  text={COPY.challenge.goalStrong(
                    STRENGTH[INFILLS.find((v) => STRENGTH[v].score >= proveGoal.minStrength) ?? 100].label,
                    strength.mid
                  )}
                />
              )}
              {proveGoal.maxLayer < 0.3 && <GoalRow palette={palette} ok={proveCheck.smooth} text={COPY.challenge.goalFinish(proveGoal.maxLayer, lh)} />}
              {proveGoal.noSag && <GoalRow palette={palette} ok={proveCheck.held} text={COPY.challenge.goalHeld(settings.supports)} />}
              <GoalRow
                palette={palette}
                ok={proveCheck.fast}
                text={COPY.challenge.goalFast(formatTime(proveGoal.limitSeconds), formatTime(proveCheck.estimate.seconds))}
              />
            </ul>
          )}
          {note && <p style={{ color: palette.danger }}>{note}</p>}
        </PanelText>
      ) : (
        <PanelText palette={palette} title={title}>
          {body}
        </PanelText>
      )}
      <div className="space-y-3">
        <SettingRow palette={palette} label={COPY.settings.layerHeight}>
          {LAYER_HEIGHTS.map((v) => (
            <Choice
              key={v}
              palette={palette}
              on={lh === v}
              glow={glowing("layerHeight", v)}
              disabled={settingsLocked}
              onClick={() => changeSettings({ layerHeight: v }, "layerHeight")}
            >
              {COPY.settings.layerChoice(QUALITY[v].label, v)}
            </Choice>
          ))}
        </SettingRow>
        <SettingRow palette={palette} label={COPY.settings.infill}>
          {INFILLS.map((v) => (
            <Choice
              key={v}
              palette={palette}
              on={settings.infill === v}
              glow={glowing("infill", v)}
              disabled={settingsLocked}
              onClick={() => changeSettings({ infill: v }, "infill")}
            >
              {COPY.settings.infillChoice(STRENGTH[v].label, v)}
            </Choice>
          ))}
        </SettingRow>
        <SettingRow palette={palette} label={COPY.settings.supports}>
          {[false, true].map((v) => (
            <Choice
              key={String(v)}
              palette={palette}
              on={settings.supports === v}
              glow={glowing("supports", v)}
              disabled={settingsLocked}
              onClick={() => changeSettings({ supports: v }, "supports")}
            >
              {COPY.settings.supportsChoice(v)}
            </Choice>
          ))}
        </SettingRow>
        {settingsLocked && (
          <p className="text-sm" style={{ color: palette.muted }}>
            {phase === "won" ? COPY.settings.locked : COPY.challenge.locked}
          </p>
        )}
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 rounded-xl border p-3 text-sm" style={{ borderColor: palette.line }}>
        <dt style={{ color: palette.muted }}>{COPY.stats.time}</dt>
        <dd className="font-semibold" style={{ color: palette.text }}>
          {COPY.stats.about(formatTime(est.seconds))}
        </dd>
        <dt style={{ color: palette.muted }}>{COPY.stats.plastic}</dt>
        <dd style={{ color: palette.text }}>
          <span className="font-semibold">{COPY.stats.about(formatGrams(est.grams))}</span>{" "}
          <span style={{ color: palette.muted }}>{COPY.stats.filament(formatMeters(est.meters))}</span>
        </dd>
        <dt style={{ color: palette.muted }}>{COPY.stats.strength}</dt>
        <dd style={{ color: palette.text }}>
          <span className="font-semibold">{strength.label}</span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full" style={{ background: palette.raised }} aria-hidden>
            <span className="block h-full rounded-full" style={{ width: `${strength.score}%`, background: brand.primary }} />
          </span>
        </dd>
        <dt style={{ color: palette.muted }}>{COPY.stats.finish}</dt>
        <dd style={{ color: palette.text }}>
          <span className="font-semibold">{quality.label}</span>
          <span style={{ color: palette.muted }}>, {quality.finish}</span>
        </dd>
      </dl>
      {changeNote && (
        <p className="text-sm" style={{ color: palette.muted }}>
          {changeNote}
        </p>
      )}
      {lastPrint && lastPrint.object === obj.id && !challengeMode && !proving && (
        <p className="text-sm" style={{ color: palette.muted }}>
          {COPY.stats.lastPrint(lastPrint.infill, formatTime(lastPrint.seconds))}
        </p>
      )}
      <p className="text-sm" style={{ color: palette.muted }}>
        {COPY.stats.note}
      </p>
    </>
  );

  const task = (id: string, label: string, extra?: string | null): SceneTask => ({
    id,
    label,
    done: done[id] !== undefined,
    proof: done[id] === undefined ? undefined : [done[id], extra].filter(Boolean).join(" "),
  });
  // A first print, then strength and what it costs, then the arch (or, when
  // the arch isn't on offer, speed).
  const tasks: SceneTask[] = challengeMode
    ? []
    : [
        task("print", COPY.tasks.print),
        task("stronger", COPY.tasks.stronger),
        hasArch
          ? task("arch", COPY.tasks.arch, predictionProof(COPY.predict.options, guess, archAnswer))
          : task("faster", COPY.tasks.faster),
      ];

  // The toolbar picks what to print; the stage's own bar holds the three steps, in order.
  const toolbar =
    !challengeMode && allowed.length > 1 ? (
      <div role="group" aria-label={COPY.toolbar.pick} className="flex flex-wrap gap-2">
        {allowed.map((id) => {
          const on = !proving && id === activeId;
          return (
            <SceneButton key={id} palette={palette} active={on} aria-pressed={on} onClick={() => chooseObject(id)}>
              {objects[id].name}
            </SceneButton>
          );
        })}
        {proving && (
          <SceneButton palette={palette} active aria-pressed>
            {COPY.challenge.jobs[proveGoal.id].title}
          </SceneButton>
        )}
      </div>
    ) : undefined;

  const sliceFirst = !challengeMode && stage === "model";
  const printButton = (() => {
    if (challengeMode && phase !== "running" && phase !== "won") {
      return (
        <SceneButton palette={palette} tone="primary" onClick={startRound}>
          <Timer className="h-4 w-4" aria-hidden />
          {phase === "ready" ? COPY.toolbar.startClock : COPY.toolbar.newRound}
        </SceneButton>
      );
    }
    if (stage !== "printer" || status === "idle") {
      const locked = archWaits ? COPY.predict.first : sliceFirst ? COPY.toolbar.sliceFirst : null;
      return (
        <SceneButton palette={palette} tone="primary" disabled={!!locked} lockedReason={locked} onClick={() => goStage("printer")}>
          <Printer className="h-4 w-4" aria-hidden />
          <span aria-hidden>{COPY.toolbar.step(3)}</span>
          {challengeMode || proving ? COPY.challenge.printIt : stage === "printer" ? COPY.toolbar.startPrinting : COPY.toolbar.print}
        </SceneButton>
      );
    }
    if (status === "running") {
      return (
        <SceneButton palette={palette} onClick={skipAhead}>
          <FastForward className="h-4 w-4" aria-hidden />
          {COPY.toolbar.skip}
        </SceneButton>
      );
    }
    return challengeMode && phase === "won" ? (
      <SceneButton palette={palette} tone="primary" onClick={startRound}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {COPY.toolbar.newRound}
      </SceneButton>
    ) : (
      <SceneButton palette={palette} onClick={startPrint}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {COPY.toolbar.again}
      </SceneButton>
    );
  })();
  const actions = (
    <div role="group" aria-label={COPY.toolbar.steps} className="flex flex-wrap items-center justify-center gap-2">
      <SceneButton palette={palette} active={stage === "model"} aria-pressed={stage === "model"} onClick={() => goStage("model")}>
        <Box className="h-4 w-4" aria-hidden />
        <span aria-hidden>{COPY.toolbar.step(1)}</span>
        {COPY.toolbar.model}
      </SceneButton>
      <SceneButton
        palette={palette}
        active={stage === "sliced"}
        aria-pressed={stage === "sliced"}
        disabled={archWaits}
        lockedReason={archWaits ? COPY.predict.first : null}
        onClick={() => goStage("sliced")}
      >
        <Layers className="h-4 w-4" aria-hidden />
        <span aria-hidden>{COPY.toolbar.step(2)}</span>
        {COPY.toolbar.slice}
      </SceneButton>
      {printButton}
    </div>
  );

  // The next thing to do, in one line.
  const P = COPY.prompt;
  const prompt = challengeMode
    ? phase === "running"
      ? P.challengeRun
      : P.challengeReady
    : proving
      ? P.proving
      : archWaits
        ? P.guess
        : stage === "model"
          ? P.slice
          : status === "running"
            ? P.printing
            : done.print === undefined
              ? P.settings
              : done.stronger === undefined
                ? P.stronger
                : hasArch && done.arch === undefined
                  ? activeId !== "arch"
                    ? P.pickArch
                    : archPrinted && sag
                      ? P.archFix
                      : P.archPrint
                  : !hasArch && done.faster === undefined
                    ? P.faster
                    : P.allDone;

  /** "Show me", outside the challenge: the next step, pointed at, with the setting it needs glowing. */
  const showMe = () => {
    if (proving) {
      const t: Exclude<Change, null> | null =
        settings.layerHeight !== proveGoal.best.layerHeight
          ? "layerHeight"
          : settings.infill !== proveGoal.best.infill
            ? "infill"
            : proveGoal.noSag && !settings.supports
              ? "supports"
              : null;
      if (t) setPointAt({ what: t, value: proveGoal.best[t] });
      say(
        "info",
        t === "layerHeight"
          ? COPY.challenge.hintLayer(proveGoal.best.layerHeight)
          : t === "infill"
            ? COPY.challenge.hintInfill(proveGoal.best.infill)
            : t === "supports"
              ? COPY.challenge.hintSupports
              : COPY.challenge.hintReady
      );
      return;
    }
    if (archWaits) return say("info", P.guess);
    if (stage === "model") return say("info", P.slice);
    if (done.print === undefined) return say("info", P.settings);
    if (done.stronger === undefined) {
      const up = INFILLS.find((v) => v > settings.infill) ?? 100;
      setPointAt({ what: "infill", value: up });
      return say("info", COPY.notice.hintStronger(up));
    }
    if (hasArch && done.arch === undefined) {
      if (activeId !== "arch") return say("info", P.pickArch);
      setPointAt({ what: "supports", value: true });
      return say("info", COPY.notice.hintSupports);
    }
    if (!hasArch && done.faster === undefined) {
      setPointAt({ what: "layerHeight", value: 0.3 });
      return say("info", COPY.notice.hintFaster);
    }
    say("info", P.allDone);
  };

  // While a round runs, the clock sits top-right on the stage: the diagram makes room for it.
  const hudRoom = challengeMode && phase === "running";

  const viewProps: PrinterViewProps = {
    live: progressRef,
    object: obj,
    settings,
    stage,
    bands,
    layers,
    layer: selLayer,
    selBand,
    path,
    pathFrac,
    progress: status === "done" ? B : status === "running" ? progress : 0,
    status,
    sag,
    failAt,
    speedUp: est.seconds / printSeconds(B),
    estimateSeconds: est.seconds,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onLayer,
    part: stage === "printer" ? part : null,
    hoverPart: stage === "printer" ? hoverPart : null,
    onPart,
    onHoverPart,
    look,
  };

  // Over the stage: one small card top-left (the layer slider, or the print's progress and the
  // tapped part), kept clear of the clock and the camera buttons on the right.
  const cardBox = `pointer-events-none absolute left-2 top-2 sm:left-3 sm:top-3 ${hudRoom ? "right-40" : "right-14 sm:right-16"}`;
  const cardStyle = { borderColor: palette.line, background: "rgba(0,0,0,0.6)" };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={challengeMode ? COPY.scene.challengeTitle : COPY.scene.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
      share={share}
      why={challengeMode ? undefined : WHY}
      prompt={prompt}
      predict={predict || undefined}
      notice={notice}
      actions={actions}
      hint={challengeMode ? null : { onShow: showMe }}
      takeaway={challengeMode ? undefined : TAKEAWAY}
      proveIt={challengeMode || proving ? null : { onStart: startProving }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <Printer3D {...viewProps} />
          {stage === "sliced" && (
            <div data-stage-hud className={cardBox}>
              <div className="pointer-events-auto w-full rounded-xl border p-2.5 backdrop-blur-md sm:max-w-[240px]" style={cardStyle}>
                <LayerSlider {...viewProps} />
                <button
                  type="button"
                  aria-expanded={showTop}
                  onClick={() => setTopOpen(!showTop)}
                  className="mt-1 inline-flex items-center text-sm font-semibold underline underline-offset-2 [@media(pointer:coarse)]:min-h-11"
                  style={{ color: palette.signal }}
                >
                  {showTop ? COPY.view.hideTop : COPY.view.showTop}
                </button>
                {showTop && (
                  <div className="mt-1">
                    <p className="mb-1 text-sm font-semibold" style={{ color: palette.text }}>
                      {COPY.view.layerFromAbove(selLayer + 1)}
                    </p>
                    <TopView {...viewProps} compact />
                  </div>
                )}
              </div>
            </div>
          )}
          {stage === "printer" && (
            <div data-stage-hud className={cardBox}>
              <div className="w-full space-y-2 sm:max-w-[290px]">
                <div className="rounded-xl border px-3 py-2 backdrop-blur-md" style={cardStyle}>
                  <PrintBar {...viewProps} />
                </div>
                {part ? (
                  <PartCard key={part} part={part} palette={palette} look={look} overlay collapsed={phone} onClose={() => setPart(null)} />
                ) : (
                  !phone && (
                    <p className="inline-block rounded-lg px-2.5 py-1.5 text-sm font-semibold" style={{ background: "rgba(0,0,0,0.55)", color: palette.muted }}>
                      {COPY.parts.hint}
                    </p>
                  )
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className={hudRoom ? "pt-20" : undefined} style={{ background: palette.bg }}>
          <PrinterFlat {...viewProps} />
        </div>
      )}
      <ChallengeHud palette={palette} challenge={challenge} onHint={takeHint} hintLabel={COPY.challenge.hint} />
    </SceneFrame>
  );
}

function SettingRow({ palette, label, children }: { palette: SceneProps["palette"]; label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1 text-sm font-semibold" style={{ color: palette.muted }}>
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Choice({
  palette,
  on,
  glow = false,
  disabled = false,
  onClick,
  children,
}: {
  palette: SceneProps["palette"];
  on: boolean;
  /** The setting a hint points at. */
  glow?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <SceneButton
      palette={palette}
      active={on}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      // Only a glowing choice brings its own style: an empty one would replace the button's.
      {...(glow && !on
        ? { style: { borderColor: palette.signal, color: palette.text, boxShadow: `0 0 0 1px ${palette.signal}, 0 0 14px ${palette.signal}` } }
        : {})}
    >
      {children}
    </SceneButton>
  );
}

function GoalRow({ palette, ok, text }: { palette: SceneProps["palette"]; ok: boolean; text: string }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
        style={{ background: ok ? palette.ok : palette.danger, color: palette.bg }}
        aria-hidden
      >
        {ok ? <Check className="h-3 w-3" strokeWidth={3} /> : <X className="h-3 w-3" strokeWidth={3} />}
      </span>
      <span style={{ color: palette.text }}>
        {text}
        <span className="sr-only">{ok ? COPY.challenge.met : COPY.challenge.notMet}</span>
      </span>
    </li>
  );
}
