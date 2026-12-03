"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Image as ImageIcon, Play, Plug, RotateCcw, Timer, ZapOff } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  predictionProof,
  useSceneView,
  type SceneTask,
  wallClock,
} from "../shared";
import type { SceneProps } from "../theme";
import {
  CAREERS,
  ELEMENTS,
  GENERATOR_DELAY_MS,
  PHOTO_DONE,
  PHOTO_RACK,
  PHOTO_STEPS,
  PHOTO_STEP_MS,
  POWER_TEXT,
  ROW_OF_UNIT,
  TEMP_BASE,
  TEMP_LIMIT,
  TEMP_RISE,
  elementOf,
  nextPhoto,
  otherRow,
  parseRack,
  rowName,
  rowTemp,
  type PhotoStage,
  type PowerState,
  type Row,
  type Unit,
} from "./model";
import { DataCenterFlat } from "./view-flat";
import { COPY } from "./copy";

const DataCenter3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

/** Where the photo is saved, for the proof lines: "row B, rack 4". */
const PHOTO_AT = parseRack(PHOTO_RACK) ?? { row: "b" as Row, index: 0 };
const photoProof = COPY.proofs.photo(rowName(PHOTO_AT.row), PHOTO_AT.index + 1);
const outagePhotoProof = COPY.proofs.outagePhoto(rowName(PHOTO_AT.row), PHOTO_AT.index + 1);
/** The copy is read-only; the prediction card takes a plain list. */
const PREDICT_OPTIONS = [...COPY.predict.options];

type Phase = "ready" | "running" | "won" | "lost";

export interface DataCenterViewProps {
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  selected: string | null;
  photo: PhotoStage;
  power: PowerState;
  /** The cooling unit that's down, if any. */
  failedUnit: Unit | null;
  /** Inlet air temperature per row, in °F, during the challenge. */
  temps: Record<Row, number> | null;
  /** The row the work was moved off, once it has been. */
  idleRow: Row | null;
  /** Glow on the failed unit when the member has been stuck a while. */
  hintUnit: Unit | null;
  /** Racks open to show their servers when tapped (not during the challenge). */
  canOpenRacks: boolean;
  onSelect: (id: string | null) => void;
}

export default function DataCenterScene({ config, brand, palette, onEvent }: SceneProps) {
  const challenge = config?.challenge === true;
  const { view, setView, support } = useSceneView();
  const reduced = support.reducedMotion;

  const [selected, setSelected] = useState<string | null>(null);
  const [story, setStory] = useState<"photo" | "power" | null>(null);
  const [photo, setPhoto] = useState<PhotoStage>("idle");
  const [power, setPower] = useState<PowerState>("normal");
  // Each ticked task, with the proof line it earned.
  const [done, setDone] = useState<Record<string, string>>({});
  // The prediction, answered by the first power cut.
  const [guess, setGuess] = useState<string | null>(null);
  const [cutSeen, setCutSeen] = useState(false);

  // Challenge
  const [phase, setPhase] = useState<Phase>("ready");
  const [failed, setFailed] = useState<Unit>(1);
  const [found, setFound] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [endAt, setEndAt] = useState(0);

  // Task bookkeeping lives in refs so `mark` is stable inside timers.
  const doneRef = useRef<Record<string, string>>({});
  const eventRef = useRef(onEvent);
  useEffect(() => {
    eventRef.current = onEvent;
  }, [onEvent]);
  // Whether the photo on its way was sent while the utility power was out.
  const photoOnBackup = useRef(false);
  const mark = useCallback((id: string, proof: string) => {
    if (doneRef.current[id]) return;
    doneRef.current = { ...doneRef.current, [id]: proof };
    setDone(doneRef.current);
    eventRef.current?.({ type: "task", id });
  }, []);

  // The photo moves one hop at a time.
  useEffect(() => {
    if (photo === "idle" || photo === "done") return;
    const t = setTimeout(() => {
      const next = nextPhoto(photo);
      setPhoto(next);
      if (next !== "done") return;
      mark("photo", photoProof);
      if (photoOnBackup.current) mark("outage-photo", outagePhotoProof);
    }, PHOTO_STEP_MS);
    return () => clearTimeout(t);
  }, [photo, mark]);

  // After a power cut, the generator comes up on its own.
  useEffect(() => {
    if (power !== "ups") return;
    const t = setTimeout(() => {
      setPower("generator");
      mark("power", COPY.proofs.power);
    }, GENERATOR_DELAY_MS);
    return () => clearTimeout(t);
  }, [power, mark]);

  // Challenge clock. The failing row heats up until the work moves or it hits the limit.
  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => {
      const t = wallClock();
      setNow(t);
      if (TEMP_BASE + TEMP_RISE * ((t - startedAt) / 1000) >= TEMP_LIMIT) {
        setEndAt(t);
        setPhase("lost");
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase, startedAt]);

  const running = challenge && phase === "running";
  const failingRow = ROW_OF_UNIT[failed];
  const showFailure = challenge && phase !== "ready";
  const clock = phase === "running" ? now : endAt;
  const seconds = showFailure ? Math.max(0, (clock - startedAt) / 1000) : 0;
  const elapsed = Math.floor(seconds);
  const temps: Record<Row, number> | null = showFailure
    ? { a: Math.round(rowTemp("a", failingRow, seconds)), b: Math.round(rowTemp("b", failingRow, seconds)) }
    : null;

  const sendPhoto = () => {
    setSelected(null);
    setStory("photo");
    photoOnBackup.current = power !== "normal";
    if (reduced) {
      setPhoto("done");
      mark("photo", photoProof);
      if (photoOnBackup.current) mark("outage-photo", outagePhotoProof);
    } else {
      setPhoto("up");
    }
  };

  const togglePower = () => {
    setSelected(null);
    setStory("power");
    if (power === "normal") {
      // The first cut is the prediction's reveal, so it waits for a pick.
      if (!guess && !cutSeen) return;
      setCutSeen(true);
      if (reduced) {
        setPower("generator");
        mark("power", COPY.proofs.power);
      } else {
        setPower("ups");
      }
    } else if (power === "generator") {
      setPower("normal");
    }
  };

  const startChallenge = () => {
    // Chosen on click, so each run is different.
    const unit: Unit = Math.random() < 0.5 ? 1 : 2;
    const t = wallClock();
    setFailed(unit);
    setFound(false);
    setNote(null);
    setSelected(null);
    setStartedAt(t);
    setNow(t);
    setEndAt(t);
    setPhase("running");
  };

  const moveWork = (row: Row) => {
    if (!found) {
      setNote({ tone: "bad", text: COPY.challenge.findFirst });
      return;
    }
    if (row === failingRow) {
      setNote({ tone: "bad", text: COPY.challenge.wrongRow(rowName(row)) });
      return;
    }
    const t = wallClock();
    const secs = Math.max(1, Math.floor((t - startedAt) / 1000));
    setEndAt(t);
    setPhase("won");
    setNote(null);
    onEvent?.({ type: "challenge-complete", seconds: secs });
  };

  const onSelect = (id: string | null) => {
    // Before the clock starts (and after it ends) the panel shows the
    // challenge's own text, so a tap shouldn't switch it to a part.
    if (challenge && !running) return;
    if (running) {
      if (!id) return;
      setSelected(id);
      if (id === "cooling-1" || id === "cooling-2") {
        const unit: Unit = id === "cooling-1" ? 1 : 2;
        if (unit === failed) {
          setFound(true);
          setNote({ tone: "ok", text: COPY.challenge.found(unit, rowName(otherRow(failingRow))) });
        } else {
          setNote({ tone: "bad", text: COPY.challenge.fine(unit) });
        }
        return;
      }
      // A tap on a row, or on any rack in it, moves the work there.
      const rack = parseRack(id);
      if (id === "row-a" || id === "row-b" || rack) {
        moveWork(rack ? rack.row : id === "row-a" ? "a" : "b");
        return;
      }
      setNote({ tone: "bad", text: COPY.challenge.notCooling(ELEMENTS[elementOf(id)].name) });
      return;
    }
    const next = id === selected ? null : id;
    setSelected(next);
    if (!next) return;
    setStory(null);
  };

  /* --------------------------------------------------------------------------
   * Side panel
   * ----------------------------------------------------------------------- */

  let panel: React.ReactNode;
  const selectedEl = selected ? ELEMENTS[elementOf(selected)] : null;

  if (challenge && phase === "ready") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.readyTitle}>
        <p>{COPY.challenge.readyHow}</p>
        <p>{COPY.challenge.readyGoal(TEMP_LIMIT)}</p>
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <Play className="h-4 w-4" aria-hidden />
            {COPY.challenge.start}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (running) {
    panel = (
      <PanelText palette={palette} title={found ? COPY.challenge.moveTitle : COPY.challenge.findTitle}>
        <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: palette.signal }}>
          <Timer className="h-5 w-5" aria-hidden />
          {COPY.challenge.seconds(elapsed)}
        </p>
        <Temps temps={temps} palette={palette} />
        {note && <p style={{ color: note.tone === "bad" ? palette.danger : palette.muted }}>{note.text}</p>}
        {!found && elapsed >= 12 && <p>{COPY.challenge.stuck}</p>}
        {found && (
          <div className="flex flex-wrap gap-2 pt-1">
            {(["a", "b"] as Row[]).map((r) => (
              <SceneButton key={r} palette={palette} onClick={() => moveWork(r)}>
                {COPY.challenge.moveTo(rowName(r))}
              </SceneButton>
            ))}
          </div>
        )}
      </PanelText>
    );
  } else if (challenge && phase === "won") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.wonTitle(elapsed)}>
        <p>{COPY.challenge.won(rowName(otherRow(failingRow)), temps?.[failingRow], rowName(failingRow))}</p>
        <p>{COPY.challenge.wonSpare}</p>
        <div className="pt-1">
          <SceneButton palette={palette} onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.again}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "lost") {
    panel = (
      <PanelText palette={palette} title={COPY.challenge.lostTitle(rowName(failingRow))}>
        <p>{COPY.challenge.lost(TEMP_LIMIT)}</p>
        <p>{COPY.challenge.lostWhich(failed)}</p>
        <div className="pt-1">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {COPY.challenge.tryAgain}
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (selectedEl) {
    const career = selectedEl.career ? CAREERS[selectedEl.career] : null;
    const rack = parseRack(selected);
    panel = (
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
          <PanelText palette={palette} title={selectedEl.name}>
            <p>{selectedEl.job}</p>
            {selectedEl.more && <p>{selectedEl.more}</p>}
          </PanelText>
        )}
        {career && (
          <div className="rounded-xl border p-3" style={{ borderColor: palette.line }}>
            <p className="text-xs font-semibold" style={{ color: palette.muted }}>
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
  } else if (story === "photo" && photo !== "idle") {
    const index = PHOTO_STEPS.findIndex((s) => s.stage === photo);
    const current = photo === "done" ? PHOTO_DONE : PHOTO_STEPS[index];
    panel = (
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
              </li>
            );
          })}
        </ol>
      </PanelText>
    );
  } else if (story === "power") {
    const p = POWER_TEXT[power];
    panel = (
      <PanelText palette={palette} title={p.title}>
        {p.text.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </PanelText>
    );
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
  const tasks: SceneTask[] = challenge
    ? []
    : [
        { id: "photo", label: COPY.tasks.photo, done: !!done.photo, proof: done.photo },
        {
          id: "power",
          label: COPY.tasks.power,
          done: !!done.power,
          proof: done.power && [done.power, said].filter(Boolean).join(" "),
        },
        { id: "outage-photo", label: COPY.tasks.outagePhoto, done: !!done["outage-photo"], proof: done["outage-photo"] },
      ];

  const predict = !challenge && (
    <PredictCard
      palette={palette}
      question={P.question}
      options={PREDICT_OPTIONS}
      picked={guess}
      onPick={setGuess}
      answer={answer}
      explain={P.explain}
    />
  );

  const photoBusy = photo === "up" || photo === "store" || photo === "copy";
  const toolbar = !challenge ? (
    <>
      <SceneButton palette={palette} onClick={sendPhoto} disabled={photoBusy}>
        <ImageIcon className="h-4 w-4" aria-hidden />
        {photo === "done" ? COPY.toolbar.sendAnother : COPY.toolbar.sendPhoto}
      </SceneButton>
      <SceneButton
        palette={palette}
        onClick={togglePower}
        disabled={power === "ups" || (power === "normal" && !guess && !cutSeen)}
        active={power !== "normal"}
        aria-pressed={power !== "normal"}
      >
        {power === "normal" ? <ZapOff className="h-4 w-4" aria-hidden /> : <Plug className="h-4 w-4" aria-hidden />}
        {power === "normal" ? COPY.toolbar.cutPower : COPY.toolbar.restorePower}
      </SceneButton>
      <span className="ml-auto hidden text-xs sm:inline" style={{ color: palette.muted }}>
        {COPY.toolbar.hint}
      </span>
    </>
  ) : undefined;

  const viewProps: DataCenterViewProps = {
    palette,
    brand,
    reducedMotion: reduced,
    selected,
    photo,
    power,
    failedUnit: showFailure ? failed : null,
    temps,
    idleRow: challenge && phase === "won" ? failingRow : null,
    hintUnit: running && !found && elapsed >= 20 ? failed : null,
    canOpenRacks: !challenge,
    onSelect,
  };

  const status =
    power === "normal" ? COPY.status.utility : power === "ups" ? COPY.status.ups : COPY.status.generator;

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title}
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
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <>
          <DataCenter3D {...viewProps} />
          <div data-stage-hud className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
            <span
              className="inline-block rounded-lg border px-2.5 py-1.5 text-xs font-semibold backdrop-blur-md"
              style={{ borderColor: palette.line, background: "rgba(0,0,0,0.55)", color: power === "normal" ? palette.text : palette.signal }}
            >
              {selectedEl && !running ? (parseRack(selected) ? COPY.rack.title : selectedEl.name) : status}
            </span>
          </div>
        </>
      ) : (
        <DataCenterFlat {...viewProps} />
      )}
    </SceneFrame>
  );
}

function Temps({ temps, palette }: { temps: Record<Row, number> | null; palette: SceneProps["palette"] }) {
  if (!temps) return null;
  return (
    <div className="flex gap-2">
      {(["a", "b"] as Row[]).map((r) => {
        const hot = temps[r] >= 80;
        return (
          <span
            key={r}
            className="rounded-md border px-2 py-1 text-sm font-semibold tabular-nums"
            style={{ borderColor: hot ? palette.danger : palette.line, color: hot ? palette.danger : palette.text }}
          >
            {COPY.challenge.temp(rowName(r), temps[r])}
          </span>
        );
      })}
    </div>
  );
}
