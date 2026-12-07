"use client";

// "Inside a data center": the learner runs the floor for a shift. A photo
// sent in from a phone shows where everything is; then three incidents come
// one at a time, each with the honest mechanics of a real building:
// - Power: the UPS batteries take over the instant the grid fails (that part
//   is automatic), but they last minutes. The learner confirms the generator
//   is running, moves the load onto it before the batteries run down, and
//   switches back to the utility once it returns.
// - Cooling: a cooling unit stops and one row's inlet air climbs. The learner
//   first finds the unit that stopped (checking the wrong one is a wrong
//   move), then brings the spare online or moves the work onto the cool row
//   before the servers overheat.
// - A drive: a rack shows an amber fault light. The learner finds the rack,
//   opens it and pulls the drive from the server with the amber light. A good
//   drive pulled by mistake puts that server at risk while it goes back in.
// In a challenge (config.challenge) the three come in a new order, each
// somewhere new, on the shared challenge clock. "Prove it" runs a practice
// night shift the same way, without the clock, and ticks all three.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRightLeft, Check, Fan, HardDrive, Image as ImageIcon, Play, Power, RotateCcw } from "lucide-react";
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
  wallClock,
} from "../shared";
import { ChallengeHud, ChallengePanel, WRONG_COST, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import {
  CAREERS,
  ELEMENTS,
  GEN_READY_SECONDS,
  PHOTO_DONE,
  PHOTO_RACK,
  PHOTO_SERVER,
  PHOTO_STEPS,
  PHOTO_STEP_MS,
  PRACTICE_SHIFT,
  REBUILD_MS,
  ROW_OF_UNIT,
  SHIFT_SPEED,
  SPARE,
  TEMP_BASE,
  TEMP_LIMIT,
  TEMP_WARN,
  TICK_MS,
  UTILITY_BACK_MS,
  coolDown,
  drawShift,
  elementOf,
  genHz,
  heatUp,
  minutes,
  nextPhoto,
  otherRow,
  parseRack,
  rowName,
  type GenState,
  type IncidentKind,
  type PhotoStage,
  type PowerState,
  type Row,
  type ShiftPlan,
  type Unit,
} from "./model";
import { DataCenterFlat } from "./view-flat";
import { AMBER } from "./tones";
import { COPY, SHARE } from "./copy";

const DataCenter3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

/** The copy is read-only; the prediction card takes a plain list. */
const PREDICT_OPTIONS = [...COPY.predict.options];
/** In practice, where to look lights up after this long on one incident. */
const HINT_AFTER_MS = 15000;
/** In a challenge (and a "Prove it" shift), the pause between one incident being fixed and the next. */
const NEXT_GAP_MS = 1400;
/** A good drive pulled by mistake goes back in and resyncs for this long before the next pull. */
const PUT_BACK_MS = 4000;

type Status = "live" | "fixed" | "lost";
interface Base {
  /** Wall-clock ms when it began. */
  at: number;
  status: Status;
  /** Wall-clock ms when it was fixed or lost. */
  doneAt: number | null;
}
interface PowerIncident extends Base {
  kind: "power";
  /** The generator has been checked and confirmed ready. */
  checked: boolean;
  /** When the load moved to the generator, and the scene seconds of battery left then. */
  movedAt: number | null;
  left: number | null;
}
interface CoolingIncident extends Base {
  kind: "cooling";
  unit: Unit;
  fix: "spare" | "move" | null;
  /** The hot row's inlet air at the moment it was fixed, °F. */
  peak: number | null;
  /** The stopped unit has been opened: the fix is unlocked. */
  found: boolean;
  /** Healthy units checked before finding it. */
  looks: number;
}
interface DriveIncident extends Base {
  kind: "drive";
  rack: string;
  server: number;
  swappedAt: number | null;
  /** Good drives pulled by mistake. */
  wrong: number;
  /** Wall-clock ms until the good drive is back in and the next pull is allowed. */
  busyUntil: number;
}
type Incident = PowerIncident | CoolingIncident | DriveIncident;

/** What the challenge's "won" card quotes. */
interface Results {
  left: number | null;
  peak: number | null;
  rack: string | null;
}
const NO_RESULTS: Results = { left: null, peak: null, rack: null };

const rackName = (id: string) => {
  const r = parseRack(id);
  return r ? COPY.rack.which(rowName(r.row), r.index + 1) : id;
};

export interface DataCenterViewProps {
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  selected: string | null;
  photo: PhotoStage;
  /** What feeds the racks right now. */
  power: PowerState;
  /** The utility feed is live. */
  gridUp: boolean;
  generator: GenState;
  /** UPS charge, 0 to 1. */
  charge: number;
  /** Scene seconds left on the batteries while they carry the load, else null. */
  batteryLeft: number | null;
  /** The cooling unit that's down, if any. */
  failedUnit: Unit | null;
  /** The spare cooling unit is running. */
  spareOn: boolean;
  /** Inlet air temperature per row, in °F, while a cooling incident is on. */
  temps: Record<Row, number> | null;
  /** The row the work was moved off. */
  idleRow: Row | null;
  /** A row whose servers shut themselves off because the air got too hot. */
  downRow: Row | null;
  /** The rack with an amber fault light, and which server in it (0 = top). */
  fault: { rack: string; server: number } | null;
  /** The new drive is filling in from the copies. */
  rebuilding: boolean;
  /** Ids of the things to glow: where the current incident is. */
  hints: string[];
  onSelect: (id: string | null) => void;
}

export default function DataCenterScene({ config, brand, palette, onEvent }: SceneProps) {
  const isChallenge = config?.challenge === true;
  const { view, setView, support } = useSceneView();
  const reduced = support.reducedMotion;
  const challenge = useChallenge(onEvent);

  const [selected, setSelected] = useState<string | null>(null);
  /** Which story the side panel follows when nothing is selected. */
  const [focus, setFocus] = useState<"photo" | "incident" | null>(null);
  const [photo, setPhoto] = useState<PhotoStage>("idle");
  // Each ticked task, with the proof line it earned.
  const [done, setDone] = useState<Record<string, string>>({});
  // The prediction, answered by the first power cut.
  const [guess, setGuess] = useState<string | null>(null);
  const [cutSeen, setCutSeen] = useState(false);

  // The shift
  const [incident, setIncident] = useState<Incident | null>(null);
  /** Index into the shift's order of the incident shown (or about to start). */
  const [step, setStep] = useState(0);
  const [now, setNow] = useState(0);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const noticeId = useRef(0);
  const [hintOn, setHintOn] = useState(false);
  const [results, setResults] = useState<Results>(NO_RESULTS);
  // "Prove it": a practice night shift, back to back, with no guidance. Clearing it ticks all three.
  const [proving, setProving] = useState(false);
  const [proofRound, setProofRound] = useState(0);
  const provedLines = useRef<Record<string, string>>({});

  const plan: ShiftPlan = useMemo(
    () =>
      isChallenge ? drawShift(Math.max(1, challenge.round)) : proving ? drawShift(1000 + proofRound) : PRACTICE_SHIFT,
    [isChallenge, challenge.round, proving, proofRound]
  );
  const running = isChallenge && challenge.phase === "running";
  /** The next incident starts on its own: a challenge round, or a "Prove it" shift. */
  const autoNext = running || proving;

  const say = useCallback((tone: SceneNotice["tone"], text: string) => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, tone, text });
  }, []);

  // Task bookkeeping lives in refs so `mark` is stable inside timers.
  const doneRef = useRef<Record<string, string>>({});
  const eventRef = useRef(onEvent);
  useEffect(() => {
    eventRef.current = onEvent;
  }, [onEvent]);
  /** Ticks a task; false when it was already done (so the caller can cue its own sound). */
  const mark = useCallback((id: string, proof: string) => {
    if (doneRef.current[id]) return false;
    doneRef.current = { ...doneRef.current, [id]: proof };
    setDone(doneRef.current);
    eventRef.current?.({ type: "task", id });
    return true;
  }, []);

  // The photo moves one hop at a time.
  useEffect(() => {
    if (photo === "idle" || photo === "done") return;
    const t = setTimeout(() => setPhoto(nextPhoto(photo)), PHOTO_STEP_MS);
    return () => clearTimeout(t);
  }, [photo]);

  /* --------------------------------------------------------------------------
   * Where the floor stands right now, worked out from the incident and the clock
   * ----------------------------------------------------------------------- */

  const sceneSecs = (from: number) => Math.max(0, ((now - from) / 1000) * SHIFT_SPEED);

  let power: PowerState = "normal";
  let gridUp = true;
  let generator: GenState = "standby";
  let charge = 1;
  let batteryLeft: number | null = null;
  let utilityBack = false;
  let genReady = false;
  let hz = 0;
  if (incident?.kind === "power") {
    if (incident.status === "lost") {
      power = "dark";
      gridUp = false;
      generator = "running";
      charge = 0;
    } else if (incident.status === "live" && incident.movedAt === null) {
      const s = sceneSecs(incident.at);
      genReady = s >= GEN_READY_SECONDS;
      hz = genHz(s);
      power = "ups";
      gridUp = false;
      generator = genReady ? "running" : "starting";
      batteryLeft = Math.max(0, plan.battery - s);
      charge = batteryLeft / plan.battery;
    } else if (incident.status === "live") {
      genReady = true;
      hz = 60;
      utilityBack = now - (incident.movedAt ?? now) >= UTILITY_BACK_MS;
      power = "generator";
      gridUp = utilityBack;
      generator = "loaded";
      charge = (incident.left ?? 0) / plan.battery;
    }
  }

  let temps: Record<Row, number> | null = null;
  let failedUnit: Unit | null = null;
  let hotRow: Row | null = null;
  let spareOn = false;
  let idleRow: Row | null = null;
  let downRow: Row | null = null;
  let settling = false;
  if (incident?.kind === "cooling") {
    hotRow = ROW_OF_UNIT[incident.unit];
    // A failed unit stays failed until a technician fixes it, whatever the fix was.
    failedUnit = incident.unit;
    let hot = TEMP_LIMIT;
    if (incident.status === "live") hot = heatUp(sceneSecs(incident.at));
    if (incident.status === "fixed") {
      const peak = incident.peak ?? TEMP_BASE;
      hot = coolDown(peak, sceneSecs(incident.doneAt ?? now));
      settling = hot > TEMP_BASE;
    }
    const t = Math.round(hot);
    temps = hotRow === "a" ? { a: t, b: TEMP_BASE } : { a: TEMP_BASE, b: t };
    spareOn = incident.fix === "spare";
    idleRow = incident.fix === "move" ? hotRow : null;
    downRow = incident.status === "lost" ? hotRow : null;
  }

  const fault =
    incident?.kind === "drive" && incident.status === "live" ? { rack: incident.rack, server: incident.server } : null;
  const rebuilding = incident?.kind === "drive" && incident.status === "live" && incident.swappedAt !== null;

  const live = incident?.status === "live";
  const isLast = step >= plan.order.length - 1;
  // Keep the clock ticking while anything on the floor is still changing.
  const ticking =
    !!incident &&
    ((live && (!isChallenge || running)) || settling || (autoNext && incident.status === "fixed" && !isLast));

  /* --------------------------------------------------------------------------
   * Starting, fixing and losing incidents
   * ----------------------------------------------------------------------- */

  const begin = (index: number, p: ShiftPlan) => {
    const t = wallClock();
    const kind: IncidentKind = p.order[index];
    const base = { at: t, status: "live" as const, doneAt: null };
    setStep(index);
    setNow(t);
    setHintOn(false);
    setSelected(null);
    setFocus("incident");
    if (kind === "power") {
      setCutSeen(true);
      setIncident({ ...base, kind, checked: false, movedAt: null, left: null });
    } else if (kind === "cooling") {
      setIncident({ ...base, kind, unit: p.unit, fix: null, peak: null, found: false, looks: 0 });
    } else {
      setIncident({ ...base, kind, rack: p.rack, server: p.server, swappedAt: null, wrong: 0, busyUntil: 0 });
    }
  };

  /** An incident is fixed: tick it off in practice, win the round on the last one, or finish a "Prove it" shift. */
  const finish = (next: Incident, t: number, taskId: "power-cut" | "cooling" | "drive", proof: string) => {
    setIncident(next);
    setNow(t);
    setSelected(null);
    if (isChallenge) {
      if (isLast) challenge.win();
      else cue("right");
      return;
    }
    if (proving) {
      provedLines.current = { ...provedLines.current, [taskId]: COPY.proofs.proved(proof) };
      if (!isLast) {
        cue("right");
        return;
      }
      // The whole night shift, cleared without the guidance: all three tick.
      const lines = provedLines.current;
      let any = false;
      (["power-cut", "cooling", "drive"] as const).forEach((id) => {
        if (lines[id] && mark(id, lines[id])) any = true;
      });
      if (!any) cue("right");
      return;
    }
    if (!mark(taskId, proof)) cue("right");
  };

  const wrongMove = (text: string) => {
    say("wrong", text);
    if (isChallenge) challenge.wrong();
    else cue("wrong");
  };

  // The batteries ran out or the row overheated.
  const lose = (t: number) => {
    if (!incident) return;
    const roundOver = isChallenge && challenge.total + WRONG_COST >= challenge.limit;
    if (isChallenge && !roundOver) {
      challenge.wrong();
      const text = incident.kind === "power" ? COPY.challenge.dark : COPY.challenge.hot(rowName(hotRow ?? "a"));
      begin(step, plan);
      say("wrong", text);
      return;
    }
    if (isChallenge) challenge.wrong();
    else cue("fail");
    setIncident({ ...incident, status: "lost", doneAt: t });
    setNow(t);
    say("wrong", incident.kind === "power" ? COPY.power.lostTry : COPY.cooling.lostTry);
  };

  // Every tick: check for the batteries running down, the row overheating,
  // the rebuild finishing, and (in a challenge or "Prove it") the next incident's turn.
  const handled = useRef(-1);
  const onTick = (t: number) => {
    if (!incident) return;
    const secs = ((t - incident.at) / 1000) * SHIFT_SPEED;
    if (incident.status === "live") {
      if (handled.current === incident.at) return;
      if (incident.kind === "power" && incident.movedAt === null && secs >= plan.battery) {
        handled.current = incident.at;
        lose(t);
      } else if (incident.kind === "cooling" && heatUp(secs) >= TEMP_LIMIT) {
        handled.current = incident.at;
        lose(t);
      } else if (incident.kind === "drive" && incident.swappedAt !== null && t - incident.swappedAt >= REBUILD_MS) {
        handled.current = incident.at;
        setResults((r) => ({ ...r, rack: incident.rack }));
        finish(
          { ...incident, status: "fixed", doneAt: t },
          t,
          "drive",
          COPY.proofs.drive(rackName(incident.rack), incident.server + 1, incident.wrong)
        );
      }
    } else if (
      incident.status === "fixed" &&
      autoNext &&
      !isLast &&
      incident.doneAt !== null &&
      t - incident.doneAt >= NEXT_GAP_MS
    ) {
      begin(step + 1, plan);
    }
  };
  const tickRef = useRef(onTick);
  useEffect(() => {
    tickRef.current = onTick;
  });
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => {
      const t = wallClock();
      setNow(t);
      tickRef.current(t);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [ticking]);

  /* Power ------------------------------------------------------------------ */

  const confirmGenerator = () => {
    if (incident?.kind !== "power" || !live || incident.checked || incident.movedAt !== null) return;
    if (!genReady) {
      wrongMove(COPY.wrong.genStarting(hz));
      return;
    }
    setIncident({ ...incident, checked: true });
    say("ok", COPY.gear.genConfirmed);
    cue("right");
  };

  const moveLoad = () => {
    if (incident?.kind !== "power" || !live || incident.movedAt !== null) return;
    if (!incident.checked) {
      wrongMove(genReady ? COPY.wrong.confirmFirst : COPY.wrong.notReady);
      return;
    }
    const t = wallClock();
    const left = Math.max(0, plan.battery - ((t - incident.at) / 1000) * SHIFT_SPEED);
    setIncident({ ...incident, movedAt: t, left });
    setResults((r) => ({ ...r, left }));
    setNow(t);
    say("ok", COPY.power.moved(minutes(left)));
    cue("right");
  };

  const switchBack = () => {
    if (incident?.kind !== "power" || !live || incident.movedAt === null) return;
    if (!utilityBack) {
      wrongMove(COPY.wrong.utilityOut);
      return;
    }
    const t = wallClock();
    const left = minutes(incident.left ?? 0);
    say("ok", COPY.power.done(left));
    finish({ ...incident, status: "fixed", doneAt: t }, t, "power-cut", COPY.proofs.power(left));
  };

  /* Cooling ---------------------------------------------------------------- */

  const fixCooling = (fix: "spare" | "move") => {
    if (incident?.kind !== "cooling" || !live || !hotRow || !incident.found) return;
    const t = wallClock();
    const peak = Math.round(heatUp(((t - incident.at) / 1000) * SHIFT_SPEED));
    setResults((r) => ({ ...r, peak }));
    const hot = rowName(hotRow);
    const cool = rowName(otherRow(hotRow));
    const proof =
      fix === "spare"
        ? COPY.proofs.coolingSpare(incident.unit, hot, peak, incident.looks)
        : COPY.proofs.coolingMove(incident.unit, hot, cool, peak, incident.looks);
    say("ok", fix === "spare" ? COPY.cooling.doneSpare(incident.unit, hot, peak) : COPY.cooling.doneMove(hot, cool, peak));
    finish({ ...incident, status: "fixed", doneAt: t, fix, peak }, t, "cooling", proof);
  };

  const moveWork = (row: Row) => {
    if (incident?.kind !== "cooling" || !live || !hotRow || !incident.found) return;
    if (row === hotRow) {
      wrongMove(COPY.wrong.hotRow(rowName(row)));
      return;
    }
    fixCooling("move");
  };

  /** Opening a cooling unit during the incident: the stopped one unlocks the fix; a running one is a wrong look. */
  const inspectUnit = (id: string) => {
    if (incident?.kind !== "cooling" || !live || incident.found || !hotRow) return;
    const unit = id === "cooling-1" ? 1 : id === "cooling-2" ? 2 : null;
    if (!unit) return;
    if (unit === incident.unit) {
      setIncident({ ...incident, found: true });
      setHintOn(false);
      say("ok", COPY.cooling.found(unit, rowName(hotRow)));
      cue("right");
      return;
    }
    setIncident({ ...incident, looks: incident.looks + 1 });
    wrongMove(COPY.wrong.wrongUnit(unit, rowName(ROW_OF_UNIT[unit as Unit]), rowName(hotRow)));
  };

  /* Drive ------------------------------------------------------------------ */

  /** Pull the drive from one server of the open rack. Only the one with the amber light is right. */
  const pullDrive = (rack: string, server: number) => {
    if (incident?.kind !== "drive" || !live || incident.swappedAt !== null) return;
    const t = wallClock();
    if (t < incident.busyUntil) return;
    if (rack !== incident.rack || server !== incident.server) {
      setIncident({ ...incident, wrong: incident.wrong + 1, busyUntil: t + PUT_BACK_MS });
      setNow(t);
      wrongMove(rack !== incident.rack ? COPY.wrong.healthyRack(rackName(rack)) : COPY.wrong.healthyServer(server + 1));
      return;
    }
    setIncident({ ...incident, swappedAt: t });
    setNow(t);
    say("ok", COPY.drive.rebuilding);
    cue("right");
  };

  /* Photo, selection and the practice shift's buttons ---------------------- */

  const sendPhoto = () => {
    setSelected(null);
    setFocus("photo");
    setPhoto(reduced ? "done" : "up");
  };

  const onSelect = (id: string | null) => {
    // Before a round starts (and after it ends) the panel shows the
    // challenge's own text, so a tap shouldn't switch it to a part.
    if (isChallenge && !running) return;
    const next = id === selected ? null : id;
    setSelected(next);
    if (next) inspectUnit(next);
  };

  // The one button that moves the practice shift along.
  const nextIndex = !incident ? 0 : incident.status === "fixed" ? step + 1 : step;
  const shiftOver = !!incident && incident.status === "fixed" && isLast;
  const startNext = () => {
    if (shiftOver) {
      if (proving) {
        setProving(false);
        begin(0, PRACTICE_SHIFT);
      } else begin(0, plan);
    } else begin(nextIndex, plan);
  };
  const nextLabel =
    incident?.status === "lost"
      ? COPY.toolbar.retry
      : shiftOver
        ? COPY.toolbar.again
        : COPY.toolbar.start[plan.order[Math.min(nextIndex, plan.order.length - 1)]];
  const needsGuess = !incident && !guess && !cutSeen;

  const proveIt = () => {
    const n = proofRound + 1;
    provedLines.current = {};
    setProofRound(n);
    setProving(true);
    begin(0, drawShift(1000 + n));
    say("info", COPY.toolbar.proveStart);
  };

  /* Hints: where the incident is ------------------------------------------- */

  let hintIds: string[] = [];
  let hintText: string | null = null;
  if (incident?.kind === "power" && live) {
    if (!incident.checked) {
      hintIds = ["generator"];
      hintText = COPY.hints.powerGen;
    } else if (incident.movedAt === null) {
      hintIds = ["switchgear"];
      hintText = COPY.hints.powerSwitch;
    } else if (utilityBack) {
      hintIds = ["switchgear"];
      hintText = COPY.hints.powerBack;
    }
  } else if (incident?.kind === "cooling" && live && hotRow) {
    if (!incident.found) {
      hintIds = [`cooling-${incident.unit}`];
      hintText = COPY.hints.coolingFind(incident.unit, rowName(hotRow));
    } else {
      hintIds = [`cooling-${SPARE}`];
      hintText = COPY.hints.coolingFix(rowName(otherRow(hotRow)));
    }
  } else if (incident?.kind === "drive" && live && incident.swappedAt === null) {
    hintIds = [incident.rack];
    hintText = selected === incident.rack ? COPY.hints.server(incident.server + 1) : COPY.hints.drive(rackName(incident.rack));
  }
  // In practice, where to look lights up on its own after a while (never in a challenge or "Prove it").
  const stuck = !isChallenge && !proving && live && !!incident && now - incident.at > HINT_AFTER_MS;
  const showHint = (hintOn || stuck) && hintIds.length > 0;

  const showMe = () => {
    if (hintText) {
      setHintOn(true);
      say("info", hintText);
      return;
    }
    if (!incident) say("info", needsGuess ? COPY.hints.guess : COPY.hints.start);
    else if (!live) say("info", incident.status === "lost" ? COPY.prompts.retry : COPY.prompts.next);
  };

  /* What to do next, in one line above the stage ---------------------------- */

  let prompt: string | null = null;
  if (isChallenge) {
    prompt = running ? null : COPY.prompts.challenge;
  } else if (!incident) {
    prompt = needsGuess ? COPY.prompts.guess : COPY.prompts.start;
  } else if (incident.status === "lost") {
    prompt = COPY.prompts.retry;
  } else if (incident.status === "fixed") {
    prompt = autoNext && !isLast ? null : shiftOver ? COPY.prompts.again : COPY.prompts.next;
  }
  if (live && incident && !proving && !isChallenge) {
    if (incident.kind === "power") {
      prompt = !incident.checked
        ? COPY.prompts.genStart
        : incident.movedAt === null
          ? COPY.prompts.genSwitch
          : utilityBack
            ? COPY.prompts.switchBack
            : COPY.prompts.waitUtility;
    } else if (incident.kind === "cooling" && hotRow) {
      prompt = incident.found ? COPY.prompts.fixCooling(rowName(otherRow(hotRow))) : COPY.prompts.findUnit(rowName(hotRow));
    } else if (incident.kind === "drive") {
      prompt =
        incident.swappedAt !== null
          ? COPY.prompts.rebuilding
          : parseRack(selected)
            ? COPY.prompts.pickServer
            : COPY.prompts.findRack;
    }
  }

  /* --------------------------------------------------------------------------
   * Side panel
   * ----------------------------------------------------------------------- */

  const steps = (items: readonly string[], doneCount: number) => (
    <div>
      <p className="text-sm font-bold" style={{ color: palette.muted }}>
        {COPY.panel.stepsHeading}
      </p>
      <ol className="mt-1 space-y-1 text-sm">
        {items.map((s, i) => {
          const passed = i < doneCount;
          const active = i === doneCount;
          return (
            <li key={s} className="flex items-start gap-2" style={{ color: active ? palette.text : palette.muted }}>
              <span
                className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                style={passed ? { background: palette.ok, borderColor: palette.ok, color: palette.bg } : { borderColor: active ? palette.signal : palette.line }}
                aria-hidden
              >
                {passed && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span>
                {s}
                <span className="sr-only">{passed ? " (done)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );

  const hintLine = showHint && hintText && (
    <p className="text-sm" style={{ color: palette.signal }}>
      {hintText}
    </p>
  );

  /** What's happening in the current incident, and what to do about it. */
  const incidentCard = (() => {
    if (!incident) return null;
    const progress = (isChallenge || proving) && (
      <p className="text-sm font-bold" style={{ color: palette.signal }}>
        {COPY.challenge.progress(step + 1, plan.order.length)}
      </p>
    );
    if (incident.kind === "power") {
      const P = COPY.power;
      if (incident.status === "lost") {
        return (
          <PanelText palette={palette} title={P.lostTitle}>
            <p>{P.lost}</p>
            <p>{P.lostTry}</p>
          </PanelText>
        );
      }
      if (incident.status === "fixed") {
        return (
          <PanelText palette={palette} title={P.doneTitle}>
            {progress}
            <p>{P.done(minutes(incident.left ?? 0))}</p>
          </PanelText>
        );
      }
      const stepsDone = incident.movedAt !== null ? 2 : incident.checked ? 1 : 0;
      return (
        <PanelText
          palette={palette}
          title={incident.movedAt === null ? P.title : utilityBack ? P.backTitle : P.movedTitle}
        >
          {progress}
          {incident.movedAt === null ? (
            <>
              <p>{P.happened}</p>
              <p>{P.manual}</p>
            </>
          ) : (
            <p>{utilityBack ? P.back : P.moved(minutes(incident.left ?? 0))}</p>
          )}
          {!proving && steps(P.steps, stepsDone)}
          {incident.movedAt === null && <p className="text-sm">{P.watch}</p>}
          {incident.movedAt === null && <p className="text-sm">{COPY.panel.speed}</p>}
          {hintLine}
        </PanelText>
      );
    }
    if (incident.kind === "cooling") {
      const C = COPY.cooling;
      const hot = rowName(ROW_OF_UNIT[incident.unit]);
      const cool = rowName(otherRow(ROW_OF_UNIT[incident.unit]));
      if (incident.status === "lost") {
        return (
          <PanelText palette={palette} title={C.lostTitle(hot)}>
            <p>{C.lost(hot)}</p>
            <p>{C.lostTry}</p>
          </PanelText>
        );
      }
      if (incident.status === "fixed") {
        const peak = incident.peak ?? TEMP_BASE;
        return (
          <PanelText palette={palette} title={C.doneTitle}>
            {progress}
            <p>{incident.fix === "spare" ? C.doneSpare(incident.unit, hot, peak) : C.doneMove(hot, cool, peak)}</p>
          </PanelText>
        );
      }
      return (
        <PanelText palette={palette} title={C.title(hot)}>
          {progress}
          <p>{C.happened(hot)}</p>
          <p>{incident.found ? C.found(incident.unit, hot) : C.ask}</p>
          <p className="text-sm">{COPY.panel.speed}</p>
          {hintLine}
        </PanelText>
      );
    }
    const D = COPY.drive;
    if (incident.status === "fixed") {
      // Only "your photo" when they sent one and it's on this very drive.
      const isPhoto = photo === "done" && incident.rack === PHOTO_RACK && incident.server === PHOTO_SERVER;
      return (
        <PanelText palette={palette} title={D.doneTitle}>
          {progress}
          <p>{D.done(rackName(incident.rack), incident.server + 1, isPhoto)}</p>
          {!isChallenge && isLast && (
            <>
              <p className="font-semibold" style={{ color: palette.text }}>
                {COPY.panel.shiftDoneTitle}
              </p>
              <p>{COPY.panel.shiftDone}</p>
            </>
          )}
        </PanelText>
      );
    }
    if (incident.swappedAt !== null) {
      return (
        <PanelText palette={palette} title={D.rebuildingTitle}>
          {progress}
          <p>{D.rebuilding}</p>
        </PanelText>
      );
    }
    return (
      <PanelText palette={palette} title={D.title}>
        {progress}
        <p>{D.happened}</p>
        <p>{D.ask}</p>
        {hintLine}
      </PanelText>
    );
  })();

  /**
   * A piece of equipment during an incident: its live state (for the panel,
   * and a short version for the stage) and the buttons it offers. The buttons
   * go in the bar on the stage, in reach while the clock runs.
   */
  const gear = (() => {
    if (!selected || !incident || !live) return null;
    const G = COPY.gear;
    const rack = parseRack(selected);
    let title = ELEMENTS[elementOf(selected)].name;
    let state: string | null = null;
    let short: string | null = null;
    let action: React.ReactNode = null;

    if (incident.kind === "power") {
      if (selected === "generator") {
        state = incident.movedAt !== null ? G.genLoaded : incident.checked ? G.genConfirmed : genReady ? G.genRunning : G.genStarting;
        short =
          incident.movedAt !== null
            ? G.genShort.loaded
            : incident.checked
              ? G.genShort.confirmed
              : genReady
                ? G.genShort.running
                : G.genShort.starting(hz);
        if (!incident.checked && incident.movedAt === null) {
          action = (
            <SceneButton palette={palette} tone="primary" onClick={confirmGenerator}>
              <Check className="h-4 w-4" aria-hidden />
              {G.genConfirm}
            </SceneButton>
          );
        }
      } else if (selected === "switchgear") {
        state = incident.movedAt === null ? G.swgOnUps : utilityBack ? G.swgReady : G.swgWaiting;
        short = incident.movedAt === null ? G.swgShort.ups : utilityBack ? G.swgShort.ready : G.swgShort.waiting;
        action =
          incident.movedAt === null ? (
            <SceneButton palette={palette} tone="primary" onClick={moveLoad}>
              <ArrowRightLeft className="h-4 w-4" aria-hidden />
              {G.swgMove}
            </SceneButton>
          ) : (
            <SceneButton palette={palette} tone="primary" onClick={switchBack}>
              <Power className="h-4 w-4" aria-hidden />
              {G.swgBack}
            </SceneButton>
          );
      } else if (selected === "ups") {
        state = incident.movedAt === null ? G.upsCarrying : G.upsRecharging;
      } else if (selected === "utility") {
        state = utilityBack ? G.utilityBack : G.utilityOut;
      } else {
        return null;
      }
    } else if (incident.kind === "cooling") {
      const unit = selected === "cooling-1" ? 1 : selected === "cooling-2" ? 2 : selected === `cooling-${SPARE}` ? SPARE : null;
      const locked = incident.found ? null : G.findFirst;
      if (unit === SPARE) {
        title = COPY.names.spare;
        state = G.spareStandby;
        short = G.spareShort;
        action = (
          <SceneButton palette={palette} tone={locked ? "default" : "primary"} onClick={() => fixCooling("spare")} disabled={!!locked} lockedReason={locked}>
            <Fan className="h-4 w-4" aria-hidden />
            {G.spareAction}
          </SceneButton>
        );
      } else if (unit) {
        title = COPY.names.cooling(unit);
        state = unit === incident.unit ? G.unitFailed(unit) : G.unitOk;
        short = G.unitShort(unit, unit !== incident.unit);
      } else if (rack) {
        title = rackName(selected);
        const row = rowName(rack.row);
        state = rack.row === hotRow ? G.rowHot(row) : G.rowCool(row);
        short = state;
        action = (
          <SceneButton palette={palette} tone={locked ? "default" : "primary"} onClick={() => moveWork(rack.row)} disabled={!!locked} lockedReason={locked}>
            <ArrowRightLeft className="h-4 w-4" aria-hidden />
            {G.moveHere(row)}
          </SceneButton>
        );
      } else {
        return null;
      }
    } else {
      if (!rack) return null;
      title = rackName(selected);
      if (incident.swappedAt === null) {
        state = G.rackLook;
        const wait = Math.max(0, incident.busyUntil - now);
        short = wait > 0 ? G.putBack(Math.ceil(wait / 1000)) : G.pullFrom;
        action = (
          <>
            {[0, 1, 2, 3].map((k) => (
              <SceneButton key={k} palette={palette} onClick={() => pullDrive(selected, k)} disabled={wait > 0}>
                <HardDrive className="h-4 w-4" aria-hidden />
                {G.server(k + 1)}
              </SceneButton>
            ))}
          </>
        );
      } else {
        state = COPY.drive.rebuilding;
      }
    }
    return { title, state, short, action };
  })();

  const gearCard = gear && (
    <PanelText palette={palette} title={gear.title}>
      {gear.state && <p>{gear.state}</p>}
    </PanelText>
  );

  /** A part of the building, outside an incident (or one that isn't part of it). */
  const infoCard = (() => {
    if (!selected) return null;
    const el = ELEMENTS[elementOf(selected)];
    const career = el.career ? CAREERS[el.career] : null;
    const rack = parseRack(selected);
    const spare = selected === `cooling-${SPARE}`;
    return (
      <>
        {rack ? (
          <PanelText palette={palette} title={COPY.rack.title}>
            <p className="text-sm font-semibold" style={{ color: palette.signal }}>
              {COPY.rack.which(rowName(rack.row), rack.index + 1)}
            </p>
            <ul className="space-y-1.5">
              {COPY.rack.items.map((item) => (
                <li key={item.name}>
                  <span className="font-semibold" style={{ color: palette.text }}>
                    {item.name}.
                  </span>{" "}
                  {item.text}
                </li>
              ))}
            </ul>
            <p className="text-sm">{COPY.rack.close}</p>
          </PanelText>
        ) : (
          <PanelText palette={palette} title={spare ? COPY.names.spare : el.name}>
            <p>{spare ? COPY.gear.spareStandby : el.job}</p>
            {el.more && !spare && <p>{el.more}</p>}
          </PanelText>
        )}
        {career && (
          <div className="rounded-xl border p-3" style={{ borderColor: palette.line }}>
            <p className="text-sm font-semibold" style={{ color: palette.muted }}>
              {COPY.panel.careerHeading}
            </p>
            <p className="mt-0.5 font-semibold" style={{ color: brand.isSponsor ? brand.primary : palette.text }}>
              {career.title}
            </p>
            <p className="mt-0.5 text-sm leading-relaxed" style={{ color: palette.muted }}>
              {career.does}
            </p>
          </div>
        )}
      </>
    );
  })();

  const photoCard = (() => {
    if (photo === "idle") return null;
    const index = PHOTO_STEPS.findIndex((s) => s.stage === photo);
    const current = photo === "done" ? PHOTO_DONE : PHOTO_STEPS[index];
    return (
      <PanelText palette={palette} title={current.title}>
        <p>{current.text}</p>
        <ol className="space-y-1 pt-1 text-sm">
          {PHOTO_STEPS.map((s, i) => {
            const passed = photo === "done" || i < index;
            const active = i === index;
            return (
              <li key={s.stage} className="flex items-center gap-2" style={{ color: active ? palette.text : palette.muted }}>
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                  style={passed ? { background: palette.ok, borderColor: palette.ok, color: palette.bg } : { borderColor: active ? palette.signal : palette.line }}
                  aria-hidden
                >
                  {passed && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                {s.title}
                <span className="sr-only">{passed ? " (done)" : active ? " (now)" : ""}</span>
              </li>
            );
          })}
        </ol>
      </PanelText>
    );
  })();

  // A new round draws a new shift and starts its first incident.
  const startRound = () => {
    const next = challenge.round + 1;
    challenge.start();
    setResults(NO_RESULTS);
    begin(0, drawShift(next));
  };
  const challengeHint = () => {
    setHintOn(true);
    setSelected(null);
    if (hintText) say("info", hintText);
  };

  let panel: React.ReactNode;
  if (isChallenge) {
    const C = COPY.challenge;
    const rackDone = results.rack ? rackName(results.rack) : rackName(plan.rack);
    panel = (
      <ChallengePanel
        palette={palette}
        challenge={{ ...challenge, start: startRound }}
        title={C.title}
        rules={
          <>
            <p>{C.rules}</p>
            <p>{C.rulesWrong}</p>
          </>
        }
        running={gearCard ?? incidentCard}
        wonBody={<p>{C.won(minutes(results.left ?? 0), results.peak ?? TEMP_BASE, rackDone)}</p>}
        failedBody={<p>{C.failed}</p>}
        hintLabel={C.hint}
        onHint={challengeHint}
      />
    );
  } else if (gearCard) {
    panel = gearCard;
  } else if (selected) {
    panel = infoCard;
  } else if (focus === "incident" && incidentCard) {
    panel = incidentCard;
  } else if (focus === "photo" && photoCard) {
    panel = photoCard;
  } else {
    panel = (
      <PanelText palette={palette} title={COPY.panel.introTitle}>
        <p>{COPY.panel.intro}</p>
        <p>{COPY.panel.introHow}</p>
      </PanelText>
    );
  }

  const P = COPY.predict;
  const answer = cutSeen ? P.answer : null;
  const said = predictionProof(PREDICT_OPTIONS, guess, answer);
  const tasks: SceneTask[] = isChallenge
    ? []
    : [
        {
          id: "power-cut",
          label: COPY.tasks.power,
          done: !!done["power-cut"],
          proof: done["power-cut"] && [done["power-cut"], said].filter(Boolean).join(" "),
        },
        { id: "cooling", label: COPY.tasks.cooling, done: !!done.cooling, proof: done.cooling },
        { id: "drive", label: COPY.tasks.drive, done: !!done.drive, proof: done.drive },
      ];

  const predict = !isChallenge ? (
    <PredictCard
      palette={palette}
      question={P.question}
      options={PREDICT_OPTIONS}
      picked={guess}
      onPick={setGuess}
      answer={answer}
      explain={P.explain}
      missed={cutSeen && !guess}
    />
  ) : undefined;

  /* The buttons for this moment, on the stage ------------------------------ */

  const photoBusy = photo === "up" || photo === "store" || photo === "copy";
  const gearBar = gear && (gear.short || gear.action) && (
    <>
      {gear.short && (
        <span className="px-1 text-[13px] font-semibold" style={{ color: palette.text }}>
          {gear.short}
        </span>
      )}
      {gear.action}
    </>
  );
  let actions: React.ReactNode = null;
  if (isChallenge) {
    actions =
      challenge.phase === "running" ? (
        gearBar
      ) : (
        <SceneButton palette={palette} tone="primary" onClick={startRound}>
          {challenge.phase === "ready" ? <Play className="h-4 w-4" aria-hidden /> : <RotateCcw className="h-4 w-4" aria-hidden />}
          {challenge.phase === "ready" ? "Start the clock" : "New round"}
        </SceneButton>
      );
  } else if (live) {
    actions = gearBar;
  } else if (!(incident?.status === "fixed" && autoNext && !isLast)) {
    actions = (
      <>
        {!incident && (
          <SceneButton palette={palette} onClick={sendPhoto} disabled={photoBusy}>
            <ImageIcon className="h-4 w-4" aria-hidden />
            {photo === "done" ? COPY.toolbar.sendAnother : COPY.toolbar.sendPhoto}
          </SceneButton>
        )}
        <SceneButton
          palette={palette}
          tone={needsGuess ? "default" : "primary"}
          onClick={startNext}
          disabled={needsGuess}
          lockedReason={needsGuess ? COPY.toolbar.predictFirst : null}
        >
          {incident?.status === "lost" || shiftOver ? <RotateCcw className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {nextLabel}
        </SceneButton>
      </>
    );
  }

  const viewProps: DataCenterViewProps = {
    palette,
    brand,
    reducedMotion: reduced,
    selected,
    photo,
    power,
    gridUp,
    generator,
    charge,
    batteryLeft,
    failedUnit,
    spareOn,
    temps,
    idleRow,
    downRow,
    fault,
    rebuilding,
    hints: showHint ? hintIds : [],
    onSelect,
  };

  const readouts = (
    <Readouts
      palette={palette}
      power={power}
      batteryLeft={batteryLeft}
      temps={temps}
      idleRow={idleRow}
      downRow={downRow}
      fault={!!fault}
      rebuilding={rebuilding}
    />
  );

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      panel={panel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      why={COPY.why}
      prompt={prompt}
      predict={predict}
      notice={notice}
      actions={actions}
      hint={isChallenge ? null : { onShow: showMe }}
      takeaway={COPY.takeaway}
      proveIt={isChallenge ? null : { onStart: proveIt }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <DataCenter3D {...viewProps} />
          {/* Top left, under the stage's "+N more names" chip, clear of the action bar at the bottom. */}
          <div data-stage-hud className="pointer-events-none absolute left-2 top-11 max-w-[calc(100%-7rem)] sm:left-3 sm:top-12">
            {readouts}
          </div>
        </>
      ) : (
        <div style={{ background: palette.bg }}>
          {/* While a round runs, the challenge clock sits top-right: keep the plan below it. */}
          <div
            className="mx-auto max-w-[760px] px-3 pt-3 sm:px-4"
            style={running ? { minHeight: 84, paddingRight: 176 } : undefined}
          >
            {readouts}
          </div>
          <DataCenterFlat {...viewProps} />
          {/* Room for the action bar, so it never covers the plan. */}
          {actions && <div className="h-20" aria-hidden />}
        </div>
      )}
      <ChallengeHud palette={palette} challenge={challenge} onHint={challengeHint} hintLabel={COPY.challenge.hint} />
    </SceneFrame>
  );
}


/** The live numbers on the stage: what feeds the racks, the battery countdown, row temperatures, a drive fault. */
function Readouts({
  palette,
  power,
  batteryLeft,
  temps,
  idleRow,
  downRow,
  fault,
  rebuilding,
}: {
  palette: SceneProps["palette"];
  power: PowerState;
  batteryLeft: number | null;
  temps: Record<Row, number> | null;
  idleRow: Row | null;
  downRow: Row | null;
  fault: boolean;
  rebuilding: boolean;
}) {
  const R = COPY.readout;
  const chips: { key: string; text: string; color: string; strong?: boolean }[] = [];
  const low = batteryLeft !== null && batteryLeft < 60;
  chips.push({
    key: "power",
    text:
      power === "normal"
        ? R.utility
        : power === "ups"
          ? R.ups(minutes(batteryLeft ?? 0))
          : power === "generator"
            ? R.generator
            : R.dark,
    color: power === "dark" || low ? palette.danger : power === "normal" ? palette.text : palette.signal,
    strong: power === "ups",
  });
  if (temps) {
    (["a", "b"] as Row[]).forEach((r) => {
      chips.push({
        key: r,
        text: R.temp(rowName(r), temps[r]) + (downRow === r ? R.down : idleRow === r ? R.workMoved : ""),
        color: temps[r] >= TEMP_WARN ? palette.danger : palette.text,
        strong: temps[r] >= TEMP_WARN,
      });
    });
  }
  if (fault) chips.push({ key: "drive", text: rebuilding ? R.rebuilding : R.fault, color: rebuilding ? palette.ok : AMBER });
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <span
          key={c.key}
          className="inline-block rounded-lg border px-2.5 py-1.5 text-[13px] font-semibold tabular-nums backdrop-blur-md"
          style={{
            borderColor: c.strong ? c.color : palette.line,
            background: "rgba(0,0,0,0.55)",
            color: c.color,
          }}
        >
          {c.text}
        </span>
      ))}
    </div>
  );
}
