"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AtSign, Link2, RotateCcw, ShieldCheck, Trash2, Zap } from "lucide-react";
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
import { ChallengeHud, ChallengePanel, LIMIT_SECONDS, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { FakeFlat } from "./view-flat";
import { habits, messagesFor, pressureResult, roundInbox, scoreOf, type Audience, type Message, type Verdict } from "./model";
import { COPY, SHARE } from "./copy";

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
  /** Messages sorted wrong first on a challenge run (they stay in the inbox until sorted right). */
  missed: Record<string, boolean>;
  /** The challenge clock is on the stage (top-right), so the views leave room for it. */
  clockShown: boolean;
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

// The course picks the inbox: `config.audience` is "adult" or "teen", and
// teens get theirs when it's missing. Keyed, so a change of audience starts a
// clean inbox instead of carrying one set's sorting over to the other.
export default function SpotTheFakeScene(props: SceneProps) {
  const audience: Audience = props.config.audience === "adult" ? "adult" : "teen";
  return <Inbox key={audience} audience={audience} {...props} />;
}

function Inbox({ audience, config, brand, palette, onEvent }: SceneProps & { audience: Audience }) {
  const challenge = config.challenge === true;
  const limit =
    typeof config.timeLimit === "number" && config.timeLimit >= 30 ? Math.round(config.timeLimit) : LIMIT_SECONDS;
  // The timed run: the shared clock and rules. Each round draws its own mix
  // and order of messages from the round number.
  const game = useChallenge(onEvent, { limit });
  const phase = game.phase;
  const full = messagesFor(audience);
  const all = useMemo(
    () => (challenge ? roundInbox(full, Math.max(1, game.round)) : full),
    [challenge, full, game.round]
  );
  const byId = useMemo(() => new Map(all.map((m) => [m.id, m])), [all]);
  const { view, setView, support } = useSceneView();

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

  // Challenge: messages sorted wrong first (they stay until sorted right), the
  // last wrong call, and the messages a hint pointed at.
  const [missed, setMissed] = useState<Record<string, boolean>>({});
  const [wrongNote, setWrongNote] = useState<{ id: string; verdict: Verdict } | null>(null);
  const [hinted, setHinted] = useState<Record<string, boolean>>({});

  const messages = all;
  const locked = challenge && phase !== "running";
  // Sorting is the reveal for the prediction, so outside a challenge it waits for a guess.
  const sortHeld = !challenge && !guess;

  // The "Try this" tasks belong to the open inbox. A challenge run has its own
  // reward, so it never sends task events.
  const mark = (id: string, proof: string) => {
    if (challenge || done[id]) return false;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
    return true;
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
    const right = (verdict === "fake") === m.fake;
    if (challenge) {
      // A wrong call costs time, and the message stays to be sorted right.
      if (!right) {
        setMissed((x) => ({ ...x, [id]: true }));
        setWrongNote({ id, verdict });
        game.wrong();
        return;
      }
      const next = { ...sorted, [id]: verdict };
      setSorted(next);
      setWrongNote(null);
      if (all.every((x) => next[x.id])) game.win();
      else cue("right");
      return;
    }
    const next = { ...sorted, [id]: verdict };
    setSorted(next);
    const allSorted = all.every((x) => next[x.id]);
    let ticked = false;
    // A fake caught after checking where it came from or where its link goes.
    if (m.fake && right && (senderShown[id] || (m.link && linkShown[id]))) {
      ticked =
        mark("checked-fake", senderShown[id] ? COPY.proofs.sender(m.from, m.address) : COPY.proofs.link(m.from, m.link!.goesTo)) ||
        ticked;
    }
    // A real message that pushes you to act fast: the answer to the prediction.
    if (!m.fake && m.pressure.length > 0) {
      setUrgentSeen(true);
      if (right) {
        const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
        ticked = mark("urgent-real", [COPY.proofs.urgentReal(m.from, m.pressure[0]), said].filter(Boolean).join(" ")) || ticked;
      }
    }
    if (allSorted) {
      const s = scoreOf(all, next);
      if (s.correct === all.length) ticked = mark("fakes", COPY.proofs.fakes(all.length, s.fakes, all.length - s.fakes)) || ticked;
    }
    // A checklist tick plays its own sound.
    if (!right) cue("wrong");
    else if (!ticked) cue("right");
  };

  const onNext = () => {
    const order = messages.map((m) => m.id);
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
    setMissed({});
    setWrongNote(null);
    setHinted({});
  };

  // A new round: a fresh inbox (its own mix and order) and the shared clock.
  const startChallenge = () => {
    clearInbox();
    game.start();
  };

  // The hint: open the message in hand (or the next one to sort), run both
  // checks on it, and name its tell.
  const onHint = () => {
    const target = (openId && !sorted[openId] ? openId : null) ?? messages.find((m) => !sorted[m.id])?.id ?? null;
    if (!target) return;
    const m = byId.get(target);
    setOpenId(target);
    setSenderShown((x) => ({ ...x, [target]: true }));
    if (m?.link) setLinkShown((x) => ({ ...x, [target]: true }));
    setHinted((x) => ({ ...x, [target]: true }));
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
    const right = (v === "fake") === m.fake && !missed[m.id];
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
  if (open) {
    panel = messagePanel(open);
  } else if (left === 0 && !challenge) {
    panel = summary;
  } else {
    panel = (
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
    );
  }

  if (challenge) {
    const C = COPY.challenge;
    const wrongMsg = wrongNote ? byId.get(wrongNote.id) : null;
    // The tell on the open message, once a hint pointed at it.
    const tell = open && hinted[open.id] && !sorted[open.id] ? open.clues[0] : null;
    panel = (
      <ChallengePanel
        palette={palette}
        challenge={{ ...game, start: startChallenge }}
        title={C.title}
        rules={
          <>
            <p>{C.rules(all.length)}</p>
            <p>{C.rulesHow}</p>
          </>
        }
        running={
          <>
            <p className="text-sm" style={{ color: palette.muted }}>
              {C.left(left, all.length)}
            </p>
            {wrongMsg && wrongNote && !sorted[wrongMsg.id] && (
              <p className="text-sm" style={{ color: palette.danger }}>
                {C.wrong(wrongMsg.from, wrongNote.verdict)}
              </p>
            )}
            {tell && (
              <p className="text-sm" style={{ color: palette.signal }}>
                {C.tell(tell)}
              </p>
            )}
            {panel}
          </>
        }
        wonBody={
          <>
            <p>{C.won(all.length, score.fakes, all.length - score.fakes)}</p>
            <p>{C.wonSlow}</p>
          </>
        }
        failedBody={<p>{C.failed(score.sorted, all.length)}</p>}
        hintLabel={C.hint}
        onHint={onHint}
      />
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
    missed,
    clockShown: challenge && phase === "running",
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
      share={{ headline: SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : (
        <>
          {view === "3d" ? <Fake3D {...viewProps} /> : <FakeFlat {...viewProps} />}
          {challenge && <ChallengeHud palette={palette} challenge={game} />}
        </>
      )}
    </SceneFrame>
  );
}
