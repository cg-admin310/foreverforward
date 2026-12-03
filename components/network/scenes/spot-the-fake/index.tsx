"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AtSign, Link2, Play, RotateCcw, ShieldCheck, Timer, Trash2, Zap } from "lucide-react";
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
import type { SceneProps } from "../theme";
import { FakeFlat } from "./view-flat";
import { habits, messagesFor, pressureResult, scoreOf, shuffled, type Audience, type Message, type Verdict } from "./model";
import { COPY } from "./copy";

const Fake3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export interface FakeViewProps {
  messages: Message[];
  openId: string | null;
  sorted: Record<string, Verdict>;
  senderShown: Record<string, boolean>;
  linkShown: Record<string, boolean>;
  pressureShown: Record<string, boolean>;
  /** True when the inbox can't be used yet (a challenge that hasn't started, or has ended). */
  locked: boolean;
  /** True while sorting waits for the learner's prediction (outside a challenge only). */
  sortHeld: boolean;
  /** True on a timed challenge run, where the pressure check isn't offered. */
  challenge: boolean;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onOpen: (id: string | null) => void;
  onSender: (id: string) => void;
  onLink: (id: string) => void;
  onPressure: (id: string) => void;
  onSort: (id: string, verdict: Verdict) => void;
  onNext: () => void;
}

type Phase = "ready" | "running" | "won" | "lost";

// The course picks the inbox: `config.audience` is "adult" or "teen", and
// teens get theirs when it's missing. Keyed, so a change of audience starts a
// clean inbox instead of carrying one set's sorting over to the other.
export default function SpotTheFakeScene(props: SceneProps) {
  const audience: Audience = props.config.audience === "adult" ? "adult" : "teen";
  return <Inbox key={audience} audience={audience} {...props} />;
}

function Inbox({ audience, config, brand, palette, onEvent }: SceneProps & { audience: Audience }) {
  const challenge = config.challenge === true;
  const all = messagesFor(audience);
  const byId = useMemo(() => new Map(all.map((m) => [m.id, m])), [all]);
  const limit =
    typeof config.timeLimit === "number" && config.timeLimit >= 30 ? Math.round(config.timeLimit) : 150;
  const { view, setView, support } = useSceneView();

  const [order, setOrder] = useState<string[]>(() => all.map((m) => m.id));
  const [openId, setOpenId] = useState<string | null>(null);
  const [sorted, setSorted] = useState<Record<string, Verdict>>({});
  const [senderShown, setSenderShown] = useState<Record<string, boolean>>({});
  const [linkShown, setLinkShown] = useState<Record<string, boolean>>({});
  const [pressureShown, setPressureShown] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  // The learner's guess about urgent messages, made before the first sort.
  const [guess, setGuess] = useState<string | null>(null);
  // True once a real message that sounds urgent has been sorted and its answer seen.
  const [urgentSeen, setUrgentSeen] = useState(false);

  // Challenge
  const [phase, setPhase] = useState<Phase>("ready");
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [wrongId, setWrongId] = useState<string | null>(null);

  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(s);
      if (s >= limit) setPhase("lost");
    }, 250);
    return () => clearInterval(timer);
  }, [phase, startedAt, limit]);

  const messages = useMemo(() => order.map((id) => byId.get(id)!), [order, byId]);
  const locked = challenge && phase !== "running";
  // Sorting is the reveal for the prediction, so outside a challenge it waits for a guess.
  const sortHeld = !challenge && !guess;

  // The "Try this" tasks belong to the open inbox. A challenge run has its own
  // reward, so it never sends task events.
  const mark = (id: string, proof: string) => {
    if (challenge || done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  const onOpen = (id: string | null) => {
    if (locked && id) return;
    setOpenId(id);
  };

  const onSender = (id: string) => {
    if (locked) return;
    setSenderShown((s) => ({ ...s, [id]: true }));
  };

  const onLink = (id: string) => {
    if (locked || !byId.get(id)?.link || linkShown[id]) return;
    setLinkShown((s) => ({ ...s, [id]: true }));
  };

  // Not offered on a challenge run: there the member reads the message cold.
  const onPressure = (id: string) => {
    if (locked || challenge) return;
    setPressureShown((s) => ({ ...s, [id]: true }));
  };

  const onSort = (id: string, verdict: Verdict) => {
    if (locked || sortHeld || sorted[id]) return;
    const m = byId.get(id)!;
    const next = { ...sorted, [id]: verdict };
    setSorted(next);
    const right = (verdict === "fake") === m.fake;
    const allSorted = all.every((x) => next[x.id]);
    if (challenge) {
      if (!right) {
        setWrongId(id);
        setPhase("lost");
        return;
      }
      if (allSorted) {
        const seconds = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
        setElapsed(seconds);
        setPhase("won");
        onEvent?.({ type: "challenge-complete", seconds });
      }
      return;
    }
    // A fake caught after checking where it came from or where its link goes.
    if (m.fake && right && (senderShown[id] || (m.link && linkShown[id]))) {
      mark("checked-fake", senderShown[id] ? COPY.proofs.sender(m.from, m.address) : COPY.proofs.link(m.from, m.link!.goesTo));
    }
    // A real message that pushes you to act fast: the answer to the prediction.
    if (!m.fake && m.pressure.length > 0) {
      setUrgentSeen(true);
      if (right) {
        const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
        mark("urgent-real", [COPY.proofs.urgentReal(m.from, m.pressure[0]), said].filter(Boolean).join(" "));
      }
    }
    if (allSorted) {
      const s = scoreOf(all, next);
      if (s.correct === all.length) mark("fakes", COPY.proofs.fakes(all.length, s.fakes, all.length - s.fakes));
    }
  };

  const onNext = () => {
    const at = openId ? order.indexOf(openId) : -1;
    const after = [...order.slice(at + 1), ...order.slice(0, at + 1)];
    setOpenId(after.find((id) => !sorted[id]) ?? null);
  };

  const clearInbox = () => {
    setOpenId(null);
    setSorted({});
    setSenderShown({});
    setLinkShown({});
    setPressureShown({});
    setWrongId(null);
  };

  const startChallenge = () => {
    clearInbox();
    // Shuffled on click, so each run is different.
    setOrder(shuffled(all.map((m) => m.id), Math.random));
    setStartedAt(Date.now());
    setElapsed(0);
    setPhase("running");
  };

  const score = scoreOf(all, sorted);
  const left = all.length - score.sorted;
  const open = openId ? byId.get(openId) ?? null : null;

  // What the open message's side panel says: before sorting, how to check it;
  // after, what gave it away and what to do.
  const messagePanel = (m: Message) => {
    const v = sorted[m.id];
    if (!v) {
      const link = m.link && linkShown[m.id] ? m.link : null;
      return (
        <>
          <PanelText palette={palette} title="Real or fake?">
            <p>
              {challenge
                ? "Check who really sent it and where any link really goes, then sort it."
                : "Before you decide, check three things: who really sent it, where any link really goes, and whether it's trying to rush you. No single clue settles it."}
            </p>
          </PanelText>
          {view === "3d" && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <SceneButton palette={palette} onClick={() => onSender(m.id)} disabled={locked || senderShown[m.id]}>
                  <AtSign className="h-4 w-4" aria-hidden />
                  Check the sender
                </SceneButton>
                {m.link && (
                  <SceneButton palette={palette} onClick={() => onLink(m.id)} disabled={locked || linkShown[m.id]}>
                    <Link2 className="h-4 w-4" aria-hidden />
                    Preview the link
                  </SceneButton>
                )}
                {!challenge && (
                  <SceneButton palette={palette} onClick={() => onPressure(m.id)} disabled={locked || pressureShown[m.id]}>
                    <Zap className="h-4 w-4" aria-hidden />
                    Spot the pressure
                  </SceneButton>
                )}
              </div>
              {/* What the checks turned up, as ordinary text: on a small screen the phone in the scene is too small to read. */}
              {(senderShown[m.id] || link) && (
                <dl className="space-y-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: palette.line }}>
                  {senderShown[m.id] && (
                    <div>
                      <dt style={{ color: palette.muted }}>Real sender</dt>
                      <dd className="break-words font-mono" style={{ color: palette.text }}>
                        {m.address}
                      </dd>
                    </div>
                  )}
                  {link && (
                    <div>
                      <dt style={{ color: palette.muted }}>Link really goes to</dt>
                      <dd className="break-all font-mono" style={{ color: palette.text }}>
                        {link.goesTo}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
              {!challenge && pressureShown[m.id] && (
                <div className="space-y-1 text-sm" style={{ color: palette.muted }}>
                  {m.pressure.length > 0 && (
                    <p style={{ color: palette.text }}>
                      <span className="font-semibold">Pressure words: </span>
                      {m.pressure.map((p) => `"${p}"`).join(", ")}
                    </p>
                  )}
                  <p>{pressureResult(m)}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <SceneButton palette={palette} onClick={() => onSort(m.id, "real")} disabled={locked || sortHeld}>
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                  Real
                </SceneButton>
                <SceneButton palette={palette} onClick={() => onSort(m.id, "fake")} disabled={locked || sortHeld}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Fake
                </SceneButton>
              </div>
              {sortHeld && (
                <p className="text-sm" style={{ color: palette.muted }}>
                  {COPY.predictFirst}
                </p>
              )}
            </div>
          )}
        </>
      );
    }
    const right = (v === "fake") === m.fake;
    return (
      <>
        <PanelText palette={palette} title={`${right ? "Good call" : "Not quite"}: it's ${m.fake ? "fake" : "real"}`}>
          <p style={{ color: palette.text }}>{m.why}</p>
          <ul className="list-disc space-y-1 pl-5">
            {m.clues.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p>
            <span className="font-semibold" style={{ color: palette.text }}>
              Sender:{" "}
            </span>
            <span className="block break-words font-mono text-sm" style={{ color: palette.text }}>
              {m.address}
            </span>
            {m.addressNote}
          </p>
          {m.link && (
            <p>
              <span className="font-semibold" style={{ color: palette.text }}>
                Link really goes to:{" "}
              </span>
              <span className="block break-all font-mono text-sm" style={{ color: palette.text }}>
                {m.link.goesTo}
              </span>
              {m.link.note}
            </p>
          )}
          {m.pressureNote && (
            <p>
              <span className="font-semibold" style={{ color: palette.text }}>
                Pressure:{" "}
              </span>
              {m.pressureNote}
            </p>
          )}
          <p className="rounded-lg border px-3 py-2" style={{ borderColor: palette.ok, color: palette.text }}>
            <span className="font-semibold">Safe move: </span>
            {m.safeMove}
          </p>
        </PanelText>
        {!locked && (
          <div>
            <SceneButton palette={palette} tone="primary" onClick={onNext}>
              {left > 0 ? "Next message" : "See how you did"}
            </SceneButton>
          </div>
        )}
      </>
    );
  };

  const summary = (
    <PanelText palette={palette} title={`You got ${score.correct} of ${all.length} right`}>
      <p>
        You caught {score.caught} of {score.fakes} fakes.
      </p>
      <p className="font-semibold" style={{ color: palette.text }}>
        Your habits
      </p>
      <ul className="list-disc space-y-1 pl-5">
        {habits(all, sorted, senderShown, linkShown).map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <p>
        Two more habits protect you even when a fake gets through: a different strong password for every account (a
        password manager makes that easy), and two-step verification, so a stolen password alone isn&apos;t enough.
      </p>
      {!challenge && !done.fakes && <p style={{ color: palette.text }}>{COPY.again}</p>}
    </PanelText>
  );

  let panel: React.ReactNode;
  if (challenge && phase === "ready") {
    panel = (
      <PanelText palette={palette} title="Clear the inbox">
        <p>
          Sort all {all.length} messages into real or fake in under {limit} seconds. One wrong call and the run is over.
        </p>
        <p>Check senders and links as you go. The clock starts when you do.</p>
        <div className="pt-2">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <Play className="h-4 w-4" aria-hidden />
            Start the clock
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "lost") {
    const wrong = wrongId ? byId.get(wrongId) : null;
    panel = (
      <PanelText palette={palette} title={wrong ? `That one was ${wrong.fake ? "fake" : "real"}` : "Out of time"}>
        {wrong ? (
          <>
            <p style={{ color: palette.text }}>{wrong.why}</p>
            <p>
              <span className="font-semibold" style={{ color: palette.text }}>
                Safe move:{" "}
              </span>
              {wrong.safeMove}
            </p>
          </>
        ) : (
          <p>
            You sorted {score.sorted} of {all.length} before the clock ran out. Checking the sender first is the
            fastest way through.
          </p>
        )}
        <div className="pt-1">
          <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Try again
          </SceneButton>
        </div>
      </PanelText>
    );
  } else if (challenge && phase === "won") {
    panel = (
      <>
        <PanelText palette={palette} title={`Inbox cleared in ${elapsed} seconds`}>
          <p>No mistakes. You caught all {score.fakes} fakes and kept every real message.</p>
          <p>
            Real life is slower than this, and that&apos;s the point: the fakes win when you rush. Take a breath, check the
            sender, and go to the app yourself.
          </p>
        </PanelText>
        <div>
          <SceneButton palette={palette} onClick={startChallenge}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Run it again
          </SceneButton>
        </div>
      </>
    );
  } else if (open) {
    panel = (
      <>
        {challenge && (
          <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: palette.signal }}>
            <Timer className="h-5 w-5" aria-hidden />
            {Math.max(0, limit - elapsed)}s left
          </p>
        )}
        {messagePanel(open)}
      </>
    );
  } else if (left === 0) {
    panel = summary;
  } else {
    panel = (
      <>
        {challenge && (
          <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: palette.signal }}>
            <Timer className="h-5 w-5" aria-hidden />
            {Math.max(0, limit - elapsed)}s left
          </p>
        )}
        <PanelText palette={palette} title="Your inbox">
          <p>
            {audience === "adult" ? "Texts, app messages and emails." : "Texts, DMs and emails."} Some are real and some
            are scams. Open each one, look for clues, and sort it into real or fake.
          </p>
          <p>
            {view === "3d"
              ? "Tap a message on the phone to open it. Tap the sender to see the real address, and tap or hover the link to see where it goes."
              : "Open a message, check the sender and the link, then decide."}
          </p>
        </PanelText>
      </>
    );
  }

  // Outside the challenge the guess sits at the top of the panel, and stays
  // there with the answer once a real message that sounds urgent is sorted.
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
        answer={urgentSeen ? COPY.predict.answer : null}
        explain={COPY.predict.explain}
      />
      {panel}
    </>
  );

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = challenge
    ? []
    : [
        task("checked-fake", COPY.tasks.checkedFake),
        task("urgent-real", COPY.tasks.urgentReal),
        task("fakes", COPY.tasks.fakes),
      ];

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {score.sorted} of {all.length} sorted
        {score.sorted > 0 && !challenge ? `, ${score.correct} right` : ""}
      </span>
      {challenge && phase === "running" && (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums" style={{ color: palette.signal }}>
          <Timer className="h-4 w-4" aria-hidden />
          {Math.max(0, limit - elapsed)}s
        </span>
      )}
      {!challenge && score.sorted > 0 && (
        <SceneButton palette={palette} className="ml-auto" onClick={clearInbox}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          Start over
        </SceneButton>
      )}
    </>
  );

  const viewProps: FakeViewProps = {
    messages,
    openId,
    sorted,
    senderShown,
    linkShown,
    pressureShown,
    locked,
    sortHeld,
    challenge,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onOpen,
    onSender,
    onLink,
    onPressure,
    onSort,
    onNext,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title="Spot the fake"
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      toolbar={toolbar}
      panel={sidePanel}
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Fake3D {...viewProps} /> : <FakeFlat {...viewProps} />}
    </SceneFrame>
  );
}
