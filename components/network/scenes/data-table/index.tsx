"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Archive, ArrowLeft, Check, Lock, Play, RotateCcw, Timer, X } from "lucide-react";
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
import {
  ACCESS,
  CHALLENGE,
  COLUMNS,
  QUESTIONS,
  ROLES,
  ROWS,
  activeFilters,
  nextSort,
  tableView,
  type Access,
  type ColumnId,
  type FilterId,
  type FilterSet,
  type QuestionId,
  type RoleId,
  type Row,
  type Sort,
} from "./model";
import { TableFlat } from "./view-flat";
import { COPY } from "./copy";

const Table3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface TableViewProps {
  sort: Sort | null;
  filters: FilterSet;
  /** Every row, in the sorted order. */
  ordered: Row[];
  /** The rows that pass the filters, in the sorted order. */
  visible: Row[];
  cabinetOpen: boolean;
  /** True when the table can't be used yet (a challenge that hasn't started, or has ended). */
  locked: boolean;
  /** True while a second filter waits for the learner's prediction: filters that are off can't be turned on yet. */
  filterHeld: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onSort: (col: ColumnId) => void;
  onFilter: (id: FilterId) => void;
  onCabinet: () => void;
}

type Phase = "ready" | "running" | "won" | "lost";
type Card = QuestionId | "privacy";

/** Seconds each wrong challenge answer costs. */
const PENALTY = 5;

export function sortSummary(sort: Sort | null): string | null {
  if (!sort) return null;
  const col = COLUMNS.find((c) => c.id === sort.col)!;
  return COPY.panel.sorted(COPY.columns[sort.col], COPY.sortWords[col.type][sort.dir]);
}

export default function DataTableScene({ config, brand, palette, onEvent }: SceneProps) {
  const challenge = config.challenge === true;
  const limit = typeof config.timeLimit === "number" && config.timeLimit >= 30 ? Math.round(config.timeLimit) : 150;
  const { view, setView, support } = useSceneView();

  const [sort, setSort] = useState<Sort | null>(null);
  const [filters, setFilters] = useState<FilterSet>({});
  const [card, setCard] = useState<Card | null>(null);
  const [picks, setPicks] = useState<Partial<Record<QuestionId, number>>>({});
  const [privacy, setPrivacy] = useState<Partial<Record<RoleId, Access>>>({});
  const [privacyChecked, setPrivacyChecked] = useState(false);
  const [privacyChecks, setPrivacyChecks] = useState(0);
  const [cabinetOpen, setCabinetOpen] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The learner's guess about a second filter, made before it goes on.
  const [guess, setGuess] = useState<string | null>(null);

  // Challenge
  const [phase, setPhase] = useState<Phase>("ready");
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [missed, setMissed] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const penalty = wrong * PENALTY;
  const used = elapsed + penalty;

  useEffect(() => {
    if (!challenge || phase !== "running") return;
    const timer = setInterval(() => {
      const s = Math.floor((wallClock() - startedAt) / 1000);
      setElapsed(s);
      if (s + penalty >= limit) setPhase("lost");
    }, 250);
    return () => clearInterval(timer);
  }, [challenge, phase, startedAt, penalty, limit]);

  const { ordered, visible } = useMemo(() => tableView(sort, filters), [sort, filters]);
  const locked = challenge && phase !== "running";
  // A second filter is the reveal for the prediction, so it waits for a guess.
  const filterHeld = !challenge && !guess && activeFilters(filters).length >= 1;

  const mark = (id: string, proof: string) => {
    if (challenge || done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  const onSort = (col: ColumnId) => {
    if (locked) return;
    setSort((s) => nextSort(s, col));
  };

  const onFilter = (id: FilterId) => {
    if (locked) return;
    const on = !filters[id];
    if (on && filterHeld) return;
    const next = { ...filters, [id]: on };
    setFilters(next);
    const stacked = activeFilters(next);
    if (on && stacked.length >= 2) {
      const left = tableView(sort, next).visible.map((r) => r.name);
      const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
      mark(
        "filter",
        [COPY.proofs.filter(stacked.map((f) => COPY.filters[f.id]), ROWS.length, left), said].filter(Boolean).join(" ")
      );
    }
  };

  const onCabinet = () => setCabinetOpen((o) => !o);

  const clearTable = () => {
    setSort(null);
    setFilters({});
  };

  const openCard = (id: Card) => {
    setCabinetOpen(false);
    setCard(id);
    const q = QUESTIONS.find((x) => x.id === id);
    if (q) {
      // Running the query: the table shows what the SQL asks for.
      setSort(q.sort);
      setFilters(q.filters);
    }
  };

  const answer = (id: QuestionId, i: number) => {
    setPicks((p) => ({ ...p, [id]: i }));
    const q = QUESTIONS.find((x) => x.id === id);
    if (q && q.answer === i) mark("query", COPY.proofs.query(COPY.questions[id].card, q.options[i]));
  };

  const pickAccess = (role: RoleId, access: Access) => {
    setPrivacy((p) => ({ ...p, [role]: access }));
    setPrivacyChecked(false);
  };

  const checkPrivacy = () => {
    setPrivacyChecked(true);
    const checks = privacyChecks + 1;
    setPrivacyChecks(checks);
    if (ROLES.every((r) => privacy[r.id] === r.answer)) mark("privacy", COPY.proofs.privacy(checks));
  };

  const startChallenge = () => {
    clearTable();
    setCabinetOpen(false);
    setIndex(0);
    setWrong(0);
    setMissed(null);
    setStartedAt(wallClock());
    setElapsed(0);
    setPhase("running");
  };

  const answerChallenge = (i: number) => {
    if (phase !== "running") return;
    const q = CHALLENGE[index];
    if (i !== q.answer) {
      const n = wrong + 1;
      setWrong(n);
      setMissed(i);
      if (elapsed + n * PENALTY >= limit) setPhase("lost");
      return;
    }
    setMissed(null);
    if (index + 1 >= CHALLENGE.length) {
      const clock = Math.floor((wallClock() - startedAt) / 1000);
      setElapsed(clock);
      setPhase("won");
      onEvent?.({ type: "challenge-complete", seconds: Math.max(1, clock + penalty) });
      return;
    }
    setIndex(index + 1);
  };

  /* --------------------------------------------------------------------- */

  const P = COPY.panel;
  const optionButton = (label: string, on: boolean, state: "right" | "wrong" | null, onClick: () => void, key: string | number) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2"
      style={{
        borderColor: state === "right" ? palette.ok : state === "wrong" ? palette.danger : on ? palette.text : palette.line,
        background: on ? palette.raised : "transparent",
        color: palette.text,
        outlineColor: palette.signal,
      }}
    >
      <span
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
        style={{ borderColor: state === "right" ? palette.ok : state === "wrong" ? palette.danger : palette.muted }}
        aria-hidden
      >
        {state === "right" && <Check className="h-3 w-3" strokeWidth={3} style={{ color: palette.ok }} />}
        {state === "wrong" && <X className="h-3 w-3" strokeWidth={3} style={{ color: palette.danger }} />}
      </span>
      {label}
    </button>
  );

  const status = (
    <div className="space-y-1.5">
      {sortSummary(sort) && <p style={{ color: palette.text }}>{sortSummary(sort)}</p>}
      {activeFilters(filters).length > 0 && (
        <p style={{ color: palette.text }}>
          {P.filtered(
            activeFilters(filters)
              .map((f) => COPY.filters[f.id])
              .join(", "),
            visible.length,
            ROWS.length
          )}
        </p>
      )}
      <p>{P.neither}</p>
    </div>
  );

  let panel: React.ReactNode;

  if (challenge) {
    const C = COPY.challenge;
    if (phase === "ready") {
      panel = (
        <PanelText palette={palette} title={C.readyTitle}>
          <p>{C.readyIntro(limit)}</p>
          <p>{C.readyRules(PENALTY)}</p>
          <div className="pt-2">
            <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
              <Play className="h-4 w-4" aria-hidden />
              {C.start}
            </SceneButton>
          </div>
        </PanelText>
      );
    } else if (phase === "won") {
      panel = (
        <PanelText palette={palette} title={C.wonTitle(Math.max(1, used))}>
          {wrong > 0 && <p>{C.wonPenalty(penalty, wrong)}</p>}
          <p>{C.wonWhy}</p>
          <div className="pt-1">
            <SceneButton palette={palette} onClick={startChallenge}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {C.again}
            </SceneButton>
          </div>
        </PanelText>
      );
    } else if (phase === "lost") {
      panel = (
        <PanelText palette={palette} title={C.lostTitle}>
          <p>{C.lostWhy}</p>
          <div className="pt-1">
            <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {C.tryAgain}
            </SceneButton>
          </div>
        </PanelText>
      );
    } else {
      const q = CHALLENGE[index];
      panel = (
        <>
          <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: limit - used <= 15 ? palette.danger : palette.signal }}>
            <Timer className="h-5 w-5" aria-hidden />
            {C.left(Math.max(0, limit - used))}
          </p>
          <PanelText palette={palette} title={C.questions[q.id] ?? ""}>
            <p className="text-sm">{C.of(index + 1, CHALLENGE.length)}</p>
          </PanelText>
          <div className="space-y-1.5" role="group" aria-label={C.questions[q.id]}>
            {q.options.map((o, i) => optionButton(o, missed === i, missed === i ? "wrong" : null, () => answerChallenge(i), `${q.id}-${i}`))}
          </div>
          {missed !== null && (
            <p className="text-sm" style={{ color: palette.danger }}>
              {C.wrong}
            </p>
          )}
          <div className="text-sm" style={{ color: palette.muted }}>
            {status}
          </div>
        </>
      );
    }
  } else if (cabinetOpen) {
    const O = COPY.oldWay;
    panel = (
      <>
        <PanelText palette={palette} title={O.title}>
          <ul className="grid grid-cols-2 gap-2 pt-1" aria-label={O.title}>
            {O.notes.map((n, i) => (
              <li
                key={n}
                className="rounded-sm px-2 py-1.5 text-[13px] leading-snug shadow"
                style={{
                  background: i % 3 === 1 ? "#F4E49A" : "#EDF1F9",
                  color: "#2B2A27",
                  transform: `rotate(${((i * 37) % 7) - 3}deg)`,
                  fontFamily: "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive",
                }}
              >
                {n}
              </li>
            ))}
          </ul>
          <p>{O.why}</p>
          <p className="font-semibold" style={{ color: palette.text }}>
            {O.winsHeading}
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {O.wins.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </PanelText>
        <div>
          <SceneButton palette={palette} onClick={onCabinet}>
            <Archive className="h-4 w-4" aria-hidden />
            {COPY.toolbar.closeOldWay}
          </SceneButton>
        </div>
      </>
    );
  } else if (card === "privacy") {
    const V = COPY.privacy;
    const wrongCount = ROLES.filter((r) => privacy[r.id] !== r.answer).length;
    panel = (
      <>
        <BackButton palette={palette} onClick={() => setCard(null)} />
        <PanelText palette={palette} title={V.card}>
          <p>{V.intro}</p>
        </PanelText>
        {ROLES.map((r) => {
          const pick = privacy[r.id];
          return (
            <div key={r.id} role="group" aria-label={V.group(V.roles[r.id])} className="space-y-1.5">
              <p className="text-sm font-semibold" style={{ color: palette.text }}>
                {V.roles[r.id]}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ACCESS.map((a) => {
                  const on = pick === a;
                  const state = privacyChecked && on ? (a === r.answer ? palette.ok : palette.danger) : null;
                  return (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={on}
                      onClick={() => pickAccess(r.id, a)}
                      className="rounded-lg border px-2.5 py-1.5 text-[13px] font-semibold focus-visible:outline focus-visible:outline-2"
                      style={{
                        borderColor: state ?? (on ? palette.text : palette.line),
                        background: on ? palette.raised : "transparent",
                        color: palette.text,
                        outlineColor: palette.signal,
                      }}
                    >
                      {V.access[a]}
                    </button>
                  );
                })}
              </div>
              {privacyChecked && (
                <p className="text-sm" style={{ color: pick === r.answer ? palette.text : palette.muted }}>
                  {V.why[r.id]}
                </p>
              )}
            </div>
          );
        })}
        <div>
          <SceneButton palette={palette} tone="primary" onClick={checkPrivacy} disabled={ROLES.some((r) => !privacy[r.id])}>
            <Lock className="h-4 w-4" aria-hidden />
            {V.check}
          </SceneButton>
        </div>
        {privacyChecked && (
          <p className="text-sm" style={{ color: wrongCount ? palette.danger : palette.ok }}>
            {wrongCount ? V.someWrong(wrongCount) : V.allRight}
          </p>
        )}
      </>
    );
  } else if (card) {
    const q = QUESTIONS.find((x) => x.id === card)!;
    const Q = COPY.questions[q.id];
    const pick = picks[q.id];
    const right = pick === q.answer;
    panel = (
      <>
        <BackButton palette={palette} onClick={() => setCard(null)} />
        <PanelText palette={palette} title={Q.card}>
          <p className="font-semibold" style={{ color: palette.muted }}>
            {P.sqlHeading}
          </p>
        </PanelText>
        <pre
          className="whitespace-pre-wrap break-words rounded-lg border px-3 py-2 font-mono text-[13px] leading-relaxed"
          style={{ borderColor: palette.line, background: palette.bg, color: palette.signal }}
        >
          {q.sql}
        </pre>
        <p className="text-sm" style={{ color: palette.muted }}>
          {P.applied}
        </p>
        <div role="group" aria-label={Q.check} className="space-y-1.5">
          <p className="text-sm font-semibold" style={{ color: palette.text }}>
            {Q.check}
          </p>
          {q.options.map((o, i) =>
            optionButton(o, pick === i, pick === i ? (i === q.answer ? "right" : "wrong") : null, () => answer(q.id, i), i)
          )}
        </div>
        {pick !== undefined && (
          <p className="text-sm" style={{ color: right ? palette.text : palette.danger }}>
            {right ? `${P.right} ${Q.why}` : P.wrong}
          </p>
        )}
      </>
    );
  } else {
    panel = (
      <>
        <PanelText palette={palette} title={P.introTitle}>
          <p>{P.intro}</p>
          <p>{view === "3d" ? P.introHow3d : P.introHowFlat}</p>
          {status}
          <p>{P.typesMatter}</p>
        </PanelText>
        <div>
          <p className="mb-1 text-sm font-semibold" style={{ color: palette.muted }}>
            {P.cardsHeading}
          </p>
          <p className="mb-2 text-sm" style={{ color: palette.muted }}>
            {P.cardsHelp}
          </p>
          <ul className="space-y-1.5">
            {[...QUESTIONS.map((q) => ({ id: q.id as Card, label: COPY.questions[q.id].card, ok: picks[q.id] === q.answer })), { id: "privacy" as Card, label: COPY.privacy.card, ok: !!done.privacy }].map(
              (c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => openCard(c.id)}
                    className="flex w-full items-start gap-2 rounded-lg border px-3 py-2.5 text-left text-sm font-semibold transition-colors hover:opacity-90 focus-visible:outline focus-visible:outline-2"
                    style={{ borderColor: palette.line, background: palette.raised, color: palette.text, outlineColor: palette.signal }}
                  >
                    {c.id === "privacy" ? (
                      <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden style={{ color: palette.signal }} />
                    ) : (
                      <span className="mt-0.5 font-mono text-xs" aria-hidden style={{ color: palette.signal }}>
                        ?
                      </span>
                    )}
                    <span className="flex-1">{c.label}</span>
                    {c.ok && <Check className="mt-0.5 h-4 w-4 shrink-0" aria-label={P.doneMark} style={{ color: palette.ok }} />}
                  </button>
                </li>
              )
            )}
          </ul>
        </div>
      </>
    );
  }

  // Outside the challenge the guess sits at the top of every panel, and stays
  // there with the answer once a second filter has gone on.
  const sidePanel = challenge ? (
    panel
  ) : (
    <>
      <PredictCard
        palette={palette}
        question={COPY.predict.question}
        options={COPY.predict.options}
        picked={guess}
        onPick={setGuess}
        answer={done.filter ? COPY.predict.answer : null}
        explain={COPY.predict.explain}
      />
      {panel}
    </>
  );

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = challenge
    ? []
    : [task("filter", COPY.tasks.filter), task("query", COPY.tasks.query), task("privacy", COPY.tasks.privacy)];

  const toolbar = (
    <>
      <span className="text-sm tabular-nums" style={{ color: palette.muted }}>
        {COPY.table.showing(visible.length, ROWS.length)}
      </span>
      {challenge && phase === "running" && (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums" style={{ color: palette.signal }}>
          <Timer className="h-4 w-4" aria-hidden />
          {COPY.challenge.left(Math.max(0, limit - used))}
        </span>
      )}
      {challenge && wrong > 0 && (
        <span className="text-sm tabular-nums" style={{ color: palette.danger }}>
          {COPY.challenge.penalty(penalty, wrong)}
        </span>
      )}
      <span className="ml-auto flex flex-wrap gap-2">
        <SceneButton palette={palette} onClick={clearTable} disabled={locked || (!sort && activeFilters(filters).length === 0)}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.toolbar.clear}
        </SceneButton>
        {!challenge && (
          <SceneButton palette={palette} active={cabinetOpen} aria-pressed={cabinetOpen} onClick={onCabinet}>
            <Archive className="h-4 w-4" aria-hidden />
            {COPY.toolbar.oldWay}
          </SceneButton>
        )}
      </span>
    </>
  );

  const viewProps: TableViewProps = {
    sort,
    filters,
    ordered,
    visible,
    cabinetOpen,
    locked,
    filterHeld,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onSort,
    onFilter,
    onCabinet: challenge ? () => {} : onCabinet,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={challenge ? COPY.title.challenge : COPY.title.explore}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={sidePanel}
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Table3D {...viewProps} /> : <TableFlat {...viewProps} showCabinet={!challenge} />}
    </SceneFrame>
  );
}

function BackButton({ palette, onClick }: { palette: SceneProps["palette"]; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 self-start rounded-md px-1 py-0.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2"
      style={{ color: palette.signal, outlineColor: palette.signal }}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      {COPY.panel.back}
    </button>
  );
}
