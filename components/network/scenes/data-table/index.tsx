"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Archive, ArrowLeft, Check, Lock, RotateCcw } from "lucide-react";
import { PanelText, PredictCard, SceneButton, SceneFrame, SceneLoading, predictionProof, useSceneView, type SceneTask } from "../shared";
import { ChallengeHud, ChallengePanel, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import {
  ACCESS,
  EMPTY_QUERY,
  PRACTICE_CARDS,
  ROLES,
  ROWS,
  card as cardOf,
  drawCards,
  hintStep,
  judge,
  nextSort,
  runQuery,
  sqlOf,
  type Access,
  type CardId,
  type ColumnId,
  type Query,
  type RoleId,
  type Row,
  type Verdict,
} from "./model";
import { QueryBuilder } from "./builder";
import { TableFlat } from "./view-flat";
import { COPY, SHARE } from "./copy";

const Table3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface TableViewProps {
  /** The learner's question: the table shows what it returns. */
  query: Query;
  /** The same question as one line of SQL. */
  sql: string;
  /** Every row, in the sorted order. */
  ordered: Row[];
  /** The rows the question returns, in the sorted order. */
  visible: Row[];
  cabinetOpen: boolean;
  /** True when the table can't be used yet (a challenge that hasn't started, or has ended). */
  locked: boolean;
  /** True while a challenge round runs: its clock sits in the stage's top-right corner. */
  hud: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onSort: (col: ColumnId) => void;
  onCabinet: () => void;
}

/** The question being built, and where the learner is in a run of cards. Belongs to one challenge round (0 outside the challenge). */
interface Play {
  round: number;
  query: Query;
  /** Which card of the round is up. */
  index: number;
  /** The last check, until the question changes. */
  verdict: Verdict | null;
  /** A short note under the builder (a hint taken, a card done). */
  note: string | null;
  /** The questions that answered this round's cards, in plain English. */
  built: string[];
}

const freshPlay = (round: number): Play => ({ round, query: EMPTY_QUERY, index: 0, verdict: null, note: null, built: [] });

/** "Who still owes for the season? Show just their names." to "Who still owes for the season?" */
function askOnly(id: CardId): string {
  const ask = COPY.cards[id].ask;
  const end = ask.indexOf("?");
  return end > 0 ? ask.slice(0, end + 1) : ask;
}

export default function DataTableScene({ config, brand, palette, onEvent }: SceneProps) {
  const challengeMode = config.challenge === true;
  const challenge = useChallenge(onEvent);
  const { view, setView, support } = useSceneView();

  const roundKey = challengeMode ? challenge.round : 0;
  const [playState, setPlayState] = useState<Play>(() => freshPlay(0));
  // A new challenge round starts from an empty question and its own cards.
  const play = playState.round === roundKey ? playState : freshPlay(roundKey);
  const setPlay = (patch: Partial<Play>) => setPlayState({ ...play, ...patch, round: roundKey });
  const { query } = play;

  const [active, setActive] = useState<CardId | "privacy" | null>(null);
  const [solved, setSolved] = useState<Partial<Record<CardId, boolean>>>({});
  const [privacy, setPrivacy] = useState<Partial<Record<RoleId, Access>>>({});
  const [privacyChecked, setPrivacyChecked] = useState(false);
  const [privacyChecks, setPrivacyChecks] = useState(0);
  const [cabinetOpen, setCabinetOpen] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The learner's guess about a second condition, made before it goes on, and whether they've seen it since.
  const [guess, setGuess] = useState<string | null>(null);
  const [secondSeen, setSecondSeen] = useState(false);

  const { ordered, visible } = useMemo(() => runQuery(query), [query]);
  const sql = sqlOf(query);
  const running = challengeMode && challenge.phase === "running";
  const locked = challengeMode && !running;
  // A second condition is the reveal for the prediction, so it waits for a guess.
  const secondHeld = !challengeMode && !guess && query.where.length === 1;

  const deck = useMemo(() => drawCards(Math.max(1, challenge.round)), [challenge.round]);
  const upNext = deck[Math.min(play.index, deck.length - 1)];

  /** Ticks a checklist item; true if it was newly ticked (SceneFrame plays the sound for it). */
  const mark = (id: string, proof: string): boolean => {
    if (challengeMode || done[id]) return false;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
    return true;
  };

  const setQuery = (next: Query) => {
    if (locked) return;
    setPlay({ query: next, verdict: null, note: null });
    if (!challengeMode && next.where.length >= 2) setSecondSeen(true);
  };

  const onSort = (col: ColumnId) => setQuery({ ...query, sort: nextSort(query.sort, col) });
  const onCabinet = () => setCabinetOpen((o) => !o);

  const openCard = (id: CardId | "privacy" | null) => {
    setCabinetOpen(false);
    setActive(id);
    setPlay({ verdict: null, note: null });
  };

  // Practice: a card is answered when the question returns exactly its rows.
  const checkCard = (id: CardId) => {
    const verdict = judge(cardOf(id), query);
    setPlay({ verdict });
    if (!verdict.ok) {
      cue("wrong");
      return;
    }
    setSolved((s) => ({ ...s, [id]: true }));
    const built = COPY.builder.sentence(query);
    const names = visible.map((r) => r.name);
    let ticked = false;
    if (query.where.length === 1) ticked = mark("one", COPY.proofs.one(built, askOnly(id), names)) || ticked;
    if (query.where.length === 2 && query.sort) {
      const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
      ticked = mark("two", [COPY.proofs.two(built, askOnly(id), names), said].filter(Boolean).join(" ")) || ticked;
    }
    if (!ticked) cue("right");
  };

  // The challenge: a wrong check is a wrong move; the last right one wins the round.
  const checkChallenge = () => {
    if (!running) return;
    const verdict = judge(cardOf(upNext), query);
    if (!verdict.ok) {
      setPlay({ verdict, note: null });
      challenge.wrong();
      return;
    }
    const built = [...play.built, COPY.builder.sentence(query)];
    if (play.index + 1 >= deck.length) {
      setPlay({ verdict, note: null, built });
      challenge.win();
      return;
    }
    cue("right");
    setPlay({ index: play.index + 1, verdict: null, note: COPY.challenge.next, built });
  };

  const takeHint = () => {
    if (!running) return;
    const step = hintStep(cardOf(upNext), query);
    if (!step) setPlay({ verdict: null, note: COPY.challenge.hintNothing });
    else setPlay({ query: step.query, verdict: null, note: COPY.challenge.hinted(step.part) });
  };

  const pickAccess = (role: RoleId, access: Access) => {
    setPrivacy((p) => ({ ...p, [role]: access }));
    setPrivacyChecked(false);
  };

  const checkPrivacy = () => {
    setPrivacyChecked(true);
    const checks = privacyChecks + 1;
    setPrivacyChecks(checks);
    if (ROLES.every((r) => privacy[r.id] === r.answer)) {
      if (!mark("privacy", COPY.proofs.privacy(checks))) cue("right");
    } else {
      cue("wrong");
    }
  };

  /* --------------------------------------------------------------------- */

  const P = COPY.panel;

  const builder = (
    <QueryBuilder palette={palette} query={query} onChange={setQuery} disabled={locked} secondHeld={secondHeld} />
  );

  /** The last check's result: a nudge toward the one part to fix, or (outside the challenge) why it's right. */
  const verdictLine = (why?: string) => {
    const v = play.verdict;
    if (!v) return null;
    return (
      <p className="text-sm" style={{ color: v.ok ? palette.ok : palette.danger }}>
        {v.ok ? [P.right, why].filter(Boolean).join(" ") : COPY.nudge(v)}
      </p>
    );
  };

  const noteLine = play.note ? (
    <p className="text-sm" style={{ color: palette.muted }}>
      {play.note}
    </p>
  ) : null;

  const cardBox = (id: CardId, kicker: string) => (
    <div className="rounded-xl border p-3" style={{ borderColor: palette.signal }}>
      <p className="text-xs font-bold" style={{ color: palette.signal }}>
        {kicker}
      </p>
      <p className="mt-1 text-[15px] font-semibold leading-snug" style={{ color: palette.text }}>
        {COPY.cards[id].ask}
      </p>
    </div>
  );

  let panel: React.ReactNode;

  if (challengeMode) {
    const C = COPY.challenge;
    panel = (
      <ChallengePanel
        palette={palette}
        challenge={challenge}
        title={C.title}
        rules={<p>{C.rules}</p>}
        running={
          <>
            {cardBox(upNext, C.of(play.index + 1, deck.length))}
            {noteLine}
            {builder}
            <div>
              <SceneButton palette={palette} tone="primary" onClick={checkChallenge}>
                <Check className="h-4 w-4" aria-hidden />
                {P.check}
              </SceneButton>
            </div>
            {verdictLine()}
          </>
        }
        wonBody={<p>{C.won(play.built)}</p>}
        failedBody={<p>{C.failed}</p>}
        hintLabel={C.hint}
        onHint={takeHint}
      />
    );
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
  } else if (active === "privacy") {
    const V = COPY.privacy;
    const wrongCount = ROLES.filter((r) => privacy[r.id] !== r.answer).length;
    panel = (
      <>
        <BackButton palette={palette} onClick={() => setActive(null)} />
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
  } else if (active) {
    panel = (
      <>
        <BackButton palette={palette} onClick={() => openCard(null)} />
        {cardBox(active, P.cardKicker)}
        {builder}
        <div>
          <SceneButton palette={palette} tone="primary" onClick={() => checkCard(active)}>
            <Check className="h-4 w-4" aria-hidden />
            {P.check}
          </SceneButton>
        </div>
        {verdictLine(COPY.cards[active].why)}
      </>
    );
  } else {
    panel = (
      <>
        <PanelText palette={palette} title={P.introTitle}>
          <p>{P.intro}</p>
          <p>{P.introTypes}</p>
        </PanelText>
        {builder}
        <div>
          <p className="mb-1 text-sm font-semibold" style={{ color: palette.muted }}>
            {P.cardsHeading}
          </p>
          <p className="mb-2 text-sm" style={{ color: palette.muted }}>
            {P.cardsHelp}
          </p>
          <ul className="space-y-1.5">
            {[
              ...PRACTICE_CARDS.map((id) => ({ id: id as CardId | "privacy", label: COPY.cards[id].ask, ok: !!solved[id] })),
              { id: "privacy" as const, label: COPY.privacy.card, ok: !!done.privacy },
            ].map((c) => (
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
            ))}
          </ul>
        </div>
      </>
    );
  }

  // Outside the challenge the guess sits at the top of every panel, and stays
  // there with the answer once a second condition has gone on.
  const sidePanel = challengeMode ? (
    panel
  ) : (
    <>
      <PredictCard
        palette={palette}
        question={COPY.predict.question}
        options={COPY.predict.options}
        picked={guess}
        onPick={setGuess}
        answer={secondSeen && guess ? COPY.predict.answer : null}
        explain={COPY.predict.explain}
      />
      {panel}
    </>
  );

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = challengeMode
    ? []
    : [task("one", COPY.tasks.one), task("two", COPY.tasks.two), task("privacy", COPY.tasks.privacy)];

  const pristine = query === EMPTY_QUERY;
  const toolbar = (
    <>
      <span className="text-sm tabular-nums" style={{ color: palette.muted }}>
        {COPY.table.showing(visible.length, ROWS.length)}
      </span>
      <span className="ml-auto flex flex-wrap gap-2">
        <SceneButton palette={palette} onClick={() => setQuery(EMPTY_QUERY)} disabled={locked || pristine}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.toolbar.clear}
        </SceneButton>
        {!challengeMode && (
          <SceneButton palette={palette} active={cabinetOpen} aria-pressed={cabinetOpen} onClick={onCabinet}>
            <Archive className="h-4 w-4" aria-hidden />
            {COPY.toolbar.oldWay}
          </SceneButton>
        )}
      </span>
    </>
  );

  const viewProps: TableViewProps = {
    query,
    sql,
    ordered,
    visible,
    cabinetOpen,
    locked,
    hud: running,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onSort,
    onCabinet: challengeMode ? () => {} : onCabinet,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={challengeMode ? COPY.title.challenge : COPY.title.explore}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={sidePanel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Table3D {...viewProps} /> : <TableFlat {...viewProps} showCabinet={!challengeMode} />}
      {challengeMode && <ChallengeHud palette={palette} challenge={challenge} />}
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
