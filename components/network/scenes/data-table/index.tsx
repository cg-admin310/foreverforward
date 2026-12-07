"use client";

// "Ask the table": a youth league's sign-up table. The learner picks a
// question card, builds the question that answers it (columns, conditions, a
// sort, how many rows), and checks it against the rows it returns. A privacy
// card asks who should see the Paid column. "Prove it" is one two-condition
// card and the privacy card, with no help.

import { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { Archive, ArrowLeft, Check, Lock, Play, RotateCcw, X } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  SceneViewDefault,
  predictionProof,
  useSceneView,
  type SceneNotice,
  type SceneTask,
} from "../shared";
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
import { COPY, SHARE, columnList, conditionPhrase } from "./copy";

const NARROW = "(max-width: 639px)";
function subscribeNarrow(callback: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}
const isNarrow = () => window.matchMedia(NARROW).matches;

/** After a wrong privacy check, the Check button rests this long while the notes are read. */
const PRIVACY_WAIT_MS = 4000;
/** The card "Prove it" opens: two conditions and a sort. */
const PROVE_CARD: CardId = "olderOwe";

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
  const scene = useSceneView();
  const { support } = scene;
  // The wall screen's rows are too small to read on a phone held upright, so a
  // narrow screen opens on the Diagram (a real table) until the learner picks
  // a view. 3D is one tap away.
  const requested = useContext(SceneViewDefault);
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false);
  const [picked, setPicked] = useState(false);
  const view = !picked && narrow && requested !== "3d" ? "diagram" : scene.view;
  const setView = (v: typeof view) => {
    setPicked(true);
    scene.setView(v);
  };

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
  /** After a wrong check: the choices it was made with, and when Check works again. */
  const [privacyHold, setPrivacyHold] = useState<{ until: number; key: string } | null>(null);
  const [clock, setClock] = useState(0);
  const [cabinetOpen, setCabinetOpen] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The learner's guess about a second condition, made before it goes on, and whether they've seen it since.
  const [guess, setGuess] = useState<string | null>(null);
  const [secondSeen, setSecondSeen] = useState(false);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const noticeId = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, tone, text });
  };
  /** The card "Show me" points at on the home panel. */
  const [pointAt, setPointAt] = useState<CardId | null>(null);
  // "Prove it": the two-condition card, then the privacy card, with no help. Both right ticks all three.
  const [proving, setProving] = useState<null | { built: string; names: string[] }>(null);
  const [provingOn, setProvingOn] = useState(false);

  const { ordered, visible } = useMemo(() => runQuery(query), [query]);
  const sql = sqlOf(query);
  const running = challengeMode && challenge.phase === "running";
  const locked = challengeMode && !running;
  // A second condition is the reveal for the prediction, so it waits for a guess (not while proving it).
  const secondHeld = !challengeMode && !provingOn && !guess && query.where.length === 1;

  const deck = useMemo(() => drawCards(Math.max(1, challenge.round)), [challenge.round]);
  const upNext = deck[Math.min(play.index, deck.length - 1)];

  // The privacy cooldown counts down on the button.
  const holding = !!privacyHold && clock < privacyHold.until;
  useEffect(() => {
    if (!privacyHold) return;
    const tick = () => setClock(Date.now());
    const id = window.setInterval(tick, 250);
    const stop = window.setTimeout(() => {
      window.clearInterval(id);
      tick();
    }, Math.max(0, privacyHold.until - Date.now()) + 50);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [privacyHold]);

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
    setPointAt(null);
    // Leaving a card also leaves "Prove it".
    setProvingOn(false);
    setProving(null);
    setPlay({ verdict: null, note: null });
  };

  const proveIt = () => {
    setProvingOn(true);
    setProving(null);
    setCabinetOpen(false);
    setActive(PROVE_CARD);
    setPointAt(null);
    setPlay({ query: EMPTY_QUERY, verdict: null, note: null });
    say("info", COPY.prompts.proveCard);
  };

  // Practice: a card is answered when the question returns exactly its rows.
  const checkCard = (id: CardId) => {
    const verdict = judge(cardOf(id), query);
    setPlay({ verdict });
    if (!verdict.ok) {
      say("wrong", COPY.nudge(verdict));
      cue("wrong");
      return;
    }
    setSolved((s) => ({ ...s, [id]: true }));
    const built = COPY.builder.sentence(query);
    const names = visible.map((r) => r.name);
    const why = COPY.cards[id].why;
    say("ok", [COPY.panel.right, why].filter(Boolean).join(" "));
    // "Prove it": the card is right; the privacy card is next.
    if (provingOn && id === PROVE_CARD && query.where.length === 2 && query.sort) {
      setProving({ built, names });
      cue("right");
      setActive("privacy");
      setPrivacyChecked(false);
      return;
    }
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
      say("wrong", COPY.nudge(verdict));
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
    say("ok", COPY.challenge.next);
    setPlay({ index: play.index + 1, verdict: null, note: COPY.challenge.next, built });
  };

  const takeHint = () => {
    if (!running) return;
    const step = hintStep(cardOf(upNext), query);
    if (!step) setPlay({ verdict: null, note: COPY.challenge.hintNothing });
    else setPlay({ query: step.query, verdict: null, note: COPY.challenge.hinted(step.part) });
    say("info", step ? COPY.challenge.hinted(step.part) : COPY.challenge.hintNothing);
  };

  const pickAccess = (role: RoleId, access: Access) => {
    setPrivacy((p) => ({ ...p, [role]: access }));
    setPrivacyChecked(false);
  };

  const privacyKey = ROLES.map((r) => privacy[r.id] ?? "").join("|");
  // A wrong check can't simply be pressed again: change a choice, after reading why.
  const unchanged = !!privacyHold && privacyHold.key === privacyKey;
  const privacyLock = ROLES.some((r) => !privacy[r.id])
    ? null
    : holding
      ? COPY.privacy.wait(Math.min(PRIVACY_WAIT_MS / 1000, Math.max(1, Math.ceil((privacyHold!.until - clock) / 1000))))
      : unchanged
        ? COPY.privacy.changeFirst
        : null;

  const checkPrivacy = () => {
    if (privacyLock || ROLES.some((r) => !privacy[r.id])) return;
    setPrivacyChecked(true);
    const checks = privacyChecks + 1;
    setPrivacyChecks(checks);
    const wrong = ROLES.filter((r) => privacy[r.id] !== r.answer);
    if (!wrong.length) {
      setPrivacyHold(null);
      say("ok", COPY.privacy.allRight);
      if (provingOn && proving) {
        // The whole fast path, done: tick all three, honestly.
        const P = COPY.proofs;
        let any = false;
        any = mark("one", P.provedOne(proving.built, askOnly(PROVE_CARD))) || any;
        any = mark("two", P.proved(P.two(proving.built, askOnly(PROVE_CARD), proving.names))) || any;
        any = mark("privacy", P.proved(P.privacy(checks))) || any;
        setProvingOn(false);
        setProving(null);
        if (!any) cue("right");
        return;
      }
      if (!mark("privacy", COPY.proofs.privacy(checks))) cue("right");
      return;
    }
    const first = wrong[0];
    say("wrong", COPY.privacy.wrongWhy(COPY.privacy.roles[first.id], COPY.privacy.why[first.id]));
    setPrivacyHold({ until: Date.now() + PRIVACY_WAIT_MS, key: privacyKey });
    cue("wrong");
  };

  /** "Show me": point at the next thing to do. */
  const showMe = () => {
    if (cabinetOpen) {
      say("info", COPY.prompts.oldWay);
      return;
    }
    if (active === "privacy") {
      say("info", COPY.privacy.hint);
      return;
    }
    if (active) {
      const c = cardOf(active);
      const step = hintStep(c, query);
      const H = COPY.hints;
      if (!step) {
        say("info", H.ready);
        return;
      }
      const a = c.answer;
      let text: string = H.ready;
      if (step.part === "show") text = H.show(columnList(a.show));
      else if (step.part === "where") {
        const missing = a.where.find((w) => !query.where.some((m) => m.col === w.col && m.op === w.op && m.value === w.value));
        text = missing ? H.where(conditionPhrase(missing)) : H.whereOff;
      } else if (step.part === "sort") text = a.sort ? H.sort(COPY.builder.sortOption(a.sort.col, a.sort.dir)) : H.sortOff;
      else if (step.part === "limit") text = H.limit(a.limit ? COPY.builder.firstN(a.limit) : COPY.builder.everyRow);
      say("info", text);
      return;
    }
    const next = PRACTICE_CARDS.find((id) => !solved[id]) ?? PRACTICE_CARDS[0];
    setPointAt(next);
    say("info", COPY.hints.pickCard);
  };

  /* --------------------------------------------------------------------- */

  const P = COPY.panel;
  const coarse = "[@media(pointer:coarse)]:min-h-11";

  const builder = (
    <QueryBuilder palette={palette} query={query} onChange={setQuery} disabled={locked} secondHeld={secondHeld} />
  );

  /** The last check's result: a nudge toward the one part to fix, or (outside the challenge) why it's right. */
  const verdictLine = (why?: string) => {
    const v = play.verdict;
    if (!v) return null;
    return (
      <p className="flex items-start gap-1.5 text-sm" style={{ color: v.ok ? palette.ok : palette.danger }}>
        {v.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
        <span>{v.ok ? [P.right, why].filter(Boolean).join(" ") : COPY.nudge(v)}</span>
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
                  transform: support.reducedMotion ? undefined : `rotate(${((i * 37) % 7) - 3}deg)`,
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
      </>
    );
  } else if (active === "privacy") {
    const V = COPY.privacy;
    const wrongCount = ROLES.filter((r) => privacy[r.id] !== r.answer).length;
    panel = (
      <>
        <BackButton palette={palette} onClick={() => openCard(null)} />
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
                  const right = a === r.answer;
                  const judged = privacyChecked && on;
                  return (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={on}
                      onClick={() => pickAccess(r.id, a)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[13px] font-semibold focus-visible:outline focus-visible:outline-2 ${coarse}`}
                      style={{
                        borderColor: judged ? (right ? palette.ok : palette.danger) : on ? palette.text : palette.line,
                        background: on ? palette.raised : "transparent",
                        color: palette.text,
                        outlineColor: palette.signal,
                      }}
                    >
                      {judged && (right ? <Check className="h-3.5 w-3.5" aria-hidden style={{ color: palette.ok }} /> : <X className="h-3.5 w-3.5" aria-hidden style={{ color: palette.danger }} />)}
                      {V.access[a]}
                      {judged && <span className="sr-only">{right ? " (right)" : " (not right)"}</span>}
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
        {verdictLine(COPY.cards[active].why)}
      </>
    );
  } else {
    // Home: the cards only. The builder opens with a card, so there's always something to check it against.
    panel = (
      <>
        <PanelText palette={palette} title={P.introTitle}>
          <p>{P.intro}</p>
          <p>{P.introTypes}</p>
        </PanelText>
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
                  className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2.5 text-left text-sm font-semibold transition-colors hover:opacity-90 focus-visible:outline focus-visible:outline-2 ${coarse}`}
                  style={{
                    borderColor: pointAt === c.id ? palette.signal : palette.line,
                    borderWidth: pointAt === c.id ? 2 : 1,
                    background: palette.raised,
                    color: palette.text,
                    outlineColor: palette.signal,
                  }}
                >
                  {c.id === "privacy" ? (
                    <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden style={{ color: palette.signal }} />
                  ) : (
                    <span className="mt-0.5 font-mono text-sm" aria-hidden style={{ color: palette.signal }}>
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

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = challengeMode
    ? []
    : [task("one", COPY.tasks.one), task("two", COPY.tasks.two), task("privacy", COPY.tasks.privacy)];

  const predict = challengeMode ? undefined : (
    <PredictCard
      palette={palette}
      question={COPY.predict.question}
      options={COPY.predict.options}
      picked={guess}
      onPick={setGuess}
      answer={secondSeen && guess ? COPY.predict.answer : null}
      explain={COPY.predict.explain}
      missed={secondSeen && !guess}
    />
  );

  /* The step's buttons, on the stage ------------------------------------ */

  let actions: React.ReactNode = null;
  let prompt: string | null = null;
  if (challengeMode) {
    if (challenge.phase === "running") {
      prompt = COPY.prompts.challengeRun;
      actions = (
        <SceneButton palette={palette} tone="primary" onClick={checkChallenge}>
          <Check className="h-4 w-4" aria-hidden />
          {P.check}
        </SceneButton>
      );
    } else {
      prompt = COPY.prompts.challenge;
      actions = (
        <SceneButton palette={palette} tone="primary" onClick={challenge.start}>
          {challenge.phase === "ready" ? <Play className="h-4 w-4" aria-hidden /> : <RotateCcw className="h-4 w-4" aria-hidden />}
          {challenge.phase === "ready" ? "Start the clock" : "New round"}
        </SceneButton>
      );
    }
  } else if (cabinetOpen) {
    prompt = COPY.prompts.oldWay;
    actions = (
      <SceneButton palette={palette} onClick={onCabinet}>
        <Archive className="h-4 w-4" aria-hidden />
        {COPY.toolbar.closeOldWay}
      </SceneButton>
    );
  } else if (active === "privacy") {
    prompt = provingOn ? COPY.prompts.provePrivacy : COPY.prompts.privacy;
    const missing = ROLES.some((r) => !privacy[r.id]);
    actions = (
      <SceneButton
        palette={palette}
        tone={privacyLock || missing ? "default" : "primary"}
        onClick={checkPrivacy}
        disabled={missing || !!privacyLock}
        lockedReason={missing ? null : privacyLock}
      >
        <Lock className="h-4 w-4" aria-hidden />
        {COPY.privacy.check}
      </SceneButton>
    );
  } else if (active) {
    prompt = provingOn ? COPY.prompts.proveCard : solved[active] ? COPY.prompts.done : COPY.prompts.build;
    actions = (
      <>
        <SceneButton palette={palette} onClick={() => openCard(null)}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {P.back}
        </SceneButton>
        <SceneButton palette={palette} tone="primary" onClick={() => checkCard(active)}>
          <Check className="h-4 w-4" aria-hidden />
          {P.check}
        </SceneButton>
      </>
    );
  } else {
    prompt = COPY.prompts.pickCard;
  }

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
      panel={panel}
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      why={COPY.why}
      prompt={prompt}
      predict={predict}
      notice={notice}
      actions={actions}
      hint={challengeMode ? null : { onShow: showMe }}
      takeaway={COPY.takeaway}
      proveIt={challengeMode ? null : { onStart: proveIt }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : view === "3d" ? (
        <Table3D {...viewProps} />
      ) : (
        <>
          <TableFlat {...viewProps} showCabinet={!challengeMode} />
          {/* Room for the action bar, so it never covers the last rows. */}
          {actions && <div className="h-20" aria-hidden style={{ background: palette.bg }} />}
        </>
      )}
      {challengeMode && <ChallengeHud palette={palette} challenge={challenge} onHint={takeHint} hintLabel={COPY.challenge.hint} />}
    </SceneFrame>
  );
}

function BackButton({ palette, onClick }: { palette: SceneProps["palette"]; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 self-start rounded-md px-1 py-0.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 [@media(pointer:coarse)]:min-h-11"
      style={{ color: palette.signal, outlineColor: palette.signal }}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      {COPY.panel.back}
    </button>
  );
}
