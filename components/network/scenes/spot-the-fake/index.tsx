"use client";

// "Spot the fake": an inbox of texts, DMs and emails, some real and some
// scams. The learner opens each one, checks who really sent it and where any
// link goes, and sorts it. Outside a timed run a message can't be sorted until
// its sender or link has been checked, and a wrong sort says what gave it away
// and lets the learner sort it again (it counts as a miss). The last checklist
// item needs a clean pass: every message right the first time. "Start over"
// deals the inbox in a new order. "Prove it" is that clean pass, cold.

import { useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, AtSign, Link2, Play, RotateCcw, ShieldCheck, Trash2, Zap } from "lucide-react";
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
import { ChallengeHud, ChallengePanel, LIMIT_SECONDS, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { FakeFlat, MessageList, Reader } from "./view-flat";
import { dealInbox, habits, messagesFor, roundInbox, scoreOf, type Audience, type Message, type Verdict } from "./model";
import { COPY, SHARE } from "./copy";

const NARROW = "(max-width: 639px)";
function subscribeNarrow(callback: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}
const isNarrow = () => window.matchMedia(NARROW).matches;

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
  /** Messages sorted wrong the first time (they stay in the inbox until sorted right). */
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
  // Outside a challenge, each "Start over" deals the same messages in a new order.
  const [deal, setDeal] = useState(0);
  const full = messagesFor(audience);
  const all = useMemo(
    () => (challenge ? roundInbox(full, Math.max(1, game.round)) : dealInbox(full, deal)),
    [challenge, full, game.round, deal]
  );
  const byId = useMemo(() => new Map(all.map((m) => [m.id, m])), [all]);
  const scene = useSceneView();
  const { support } = scene;
  // The phone's screen in 3D is too small to read on a phone held upright, so
  // a narrow screen opens on the Diagram (a real list and reader) until the
  // learner picks a view. 3D is one tap away.
  const requested = useContext(SceneViewDefault);
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false);
  const [picked, setPicked] = useState(false);
  const view = !picked && narrow && requested !== "3d" ? "diagram" : scene.view;
  const setView = (v: typeof view) => {
    setPicked(true);
    scene.setView(v);
  };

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
  // Messages sorted wrong the first time (they stay until sorted right), and the messages a hint pointed at.
  const [missed, setMissed] = useState<Record<string, boolean>>({});
  const [hinted, setHinted] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const noticeId = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, tone, text });
  };
  // "Prove it": a fresh deal, sorted cold. A clean pass ticks all three.
  const [proving, setProving] = useState(false);

  const messages = all;
  const locked = challenge && phase !== "running";
  // Sorting is the reveal for the prediction, so outside a challenge (and "Prove it") it waits for a guess.
  const sortHeld = !challenge && !proving && !guess;
  /** Outside a timed run, a message is sorted only after its sender or link has been checked. */
  const needsCheck = (id: string) => !challenge && !senderShown[id] && !linkShown[id];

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

  // Not offered on a challenge run or "Prove it": there the member reads the message cold.
  const onPressure = (id: string) => {
    if (locked || challenge || proving) return;
    setPressureShown((s) => ({ ...s, [id]: true }));
  };

  const onSort = (id: string, verdict: Verdict) => {
    if (locked || sortHeld || sorted[id]) return;
    if (needsCheck(id)) {
      say("info", COPY.actions.checkFirst);
      return;
    }
    const m = byId.get(id)!;
    const right = (verdict === "fake") === m.fake;
    if (challenge) {
      // A wrong call costs time, and the message stays to be sorted right.
      if (!right) {
        setMissed((x) => ({ ...x, [id]: true }));
        say("wrong", COPY.challenge.wrong(m.from, verdict));
        game.wrong();
        return;
      }
      const next = { ...sorted, [id]: verdict };
      setSorted(next);
      say("ok", COPY.verdict.right(m.fake));
      if (all.every((x) => next[x.id])) game.win();
      else cue("right");
      return;
    }
    // A wrong sort: say what gave it away, and let them sort it again. It counts as a miss.
    if (!right) {
      setMissed((x) => ({ ...x, [id]: true }));
      if (!m.fake && m.pressure.length > 0) setUrgentSeen(true);
      say("wrong", COPY.verdict.wrong(m.fake, m.clues[0] ?? m.why));
      cue("wrong");
      return;
    }
    const firstTry = !missed[id];
    const next = { ...sorted, [id]: verdict };
    setSorted(next);
    say("ok", firstTry ? `${COPY.verdict.right(m.fake)} ${m.why}` : COPY.verdict.later(m.fake));
    const allSorted = all.every((x) => next[x.id]);
    const clean = all.every((x) => !missed[x.id]);
    let ticked = false;

    if (proving) {
      if (!allSorted) {
        cue("right");
        return;
      }
      if (!clean) {
        const n = all.filter((x) => missed[x.id]).length;
        say("wrong", COPY.proofDone.miss(n));
        cue("wrong");
        return;
      }
      // The whole inbox, right the first time, with no help: all three tick, each with what really happened.
      const P = COPY.proofs;
      const fake = all.find((x) => x.fake && senderShown[x.id]) ?? all.find((x) => x.fake && x.link && linkShown[x.id]);
      const urgent = all.find((x) => !x.fake && x.pressure.length > 0);
      if (fake) {
        const line = senderShown[fake.id] ? P.sender(fake.from, fake.address) : P.link(fake.from, fake.link!.goesTo);
        ticked = mark("checked-fake", P.proved(line)) || ticked;
      }
      if (urgent) ticked = mark("urgent-real", P.proved(P.urgentReal(urgent.from, urgent.pressure[0]))) || ticked;
      const s = scoreOf(all, next);
      ticked = mark("fakes", P.proved(P.fakes(all.length, s.fakes, all.length - s.fakes))) || ticked;
      setProving(false);
      if (!ticked) cue("right");
      return;
    }

    // A fake caught first time, after checking where it came from or where its link goes.
    if (m.fake && firstTry && (senderShown[id] || (m.link && linkShown[id]))) {
      ticked =
        mark("checked-fake", senderShown[id] ? COPY.proofs.sender(m.from, m.address) : COPY.proofs.link(m.from, m.link!.goesTo)) ||
        ticked;
    }
    // A real message that pushes you to act fast: the answer to the prediction.
    if (!m.fake && m.pressure.length > 0) {
      setUrgentSeen(true);
      if (firstTry) {
        const said = predictionProof(COPY.predict.options, guess, COPY.predict.answer);
        ticked = mark("urgent-real", [COPY.proofs.urgentReal(m.from, m.pressure[0]), said].filter(Boolean).join(" ")) || ticked;
      }
    }
    if (allSorted && clean) {
      const s = scoreOf(all, next);
      ticked = mark("fakes", COPY.proofs.fakes(all.length, s.fakes, all.length - s.fakes)) || ticked;
    }
    if (!ticked) cue("right");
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
    setHinted({});
  };

  /** Start over: a new deal, so a clean pass is a real read of every message. */
  const startOver = () => {
    clearInbox();
    setDeal((d) => d + 1);
  };

  const proveIt = () => {
    startOver();
    setProving(true);
    say("info", COPY.prompts.proof);
  };

  // A new round: a fresh inbox (its own mix and order) and the shared clock.
  const startChallenge = () => {
    clearInbox();
    game.start();
  };

  // The challenge hint: open the message in hand (or the next one to sort), run both
  // checks on it, and name its tell.
  const onHint = () => {
    const target = (openId && !sorted[openId] ? openId : null) ?? messages.find((m) => !sorted[m.id])?.id ?? null;
    if (!target) return;
    const m = byId.get(target);
    setOpenId(target);
    setSenderShown((x) => ({ ...x, [target]: true }));
    if (m?.link) setLinkShown((x) => ({ ...x, [target]: true }));
    setHinted((x) => ({ ...x, [target]: true }));
    if (m?.clues[0]) say("info", COPY.challenge.tell(m.clues[0]));
  };

  const score = scoreOf(all, sorted);
  const left = all.length - score.sorted;
  const open = openId ? byId.get(openId) ?? null : null;
  const firstTryRight = all.filter((m) => sorted[m.id] && !missed[m.id]).length;

  // Practice "Show me": the next step on the message in hand, never the answer.
  const showMe = () => {
    const H = COPY.hints;
    if (!open || sorted[open.id]) {
      const next = messages.find((m) => !sorted[m.id]);
      if (next) setOpenId(next.id);
      say("info", H.open);
      return;
    }
    if (!senderShown[open.id]) say("info", H.sender);
    else if (open.link && !linkShown[open.id]) say("info", H.link);
    else say("info", H.decide);
  };

  // What the open message's side panel says. In 3D the message itself is here
  // too, as text (the phone in the scene is the picture of it); after sorting,
  // what gave it away and what to do.
  const explain = (m: Message) => (
    <PanelText palette={palette} title={COPY.verdict.why(m.fake)}>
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

  const messagePanel = (m: Message) => {
    const v = sorted[m.id];
    if (view === "3d") {
      // The readable copy of what's on the phone, with its checks.
      return (
        <>
          <div className="rounded-xl border p-3" style={{ borderColor: palette.line }}>
            <Reader {...viewProps} message={m} />
          </div>
          {v && explain(m)}
          {!v && challenge && hinted[m.id] && m.clues[0] && (
            <p className="text-sm" style={{ color: palette.signal }}>
              {COPY.challenge.tell(m.clues[0])}
            </p>
          )}
        </>
      );
    }
    if (v) return explain(m);
    return (
      <PanelText palette={palette} title="Real or fake?">
        <p>
          {challenge
            ? "Check who really sent it and where any link really goes, then sort it."
            : "Before you decide, check three things: who really sent it, where any link really goes, and whether it's trying to rush you. No single clue settles it."}
        </p>
        {challenge && hinted[m.id] && m.clues[0] && <p style={{ color: palette.signal }}>{COPY.challenge.tell(m.clues[0])}</p>}
      </PanelText>
    );
  };

  const summary = (
    <PanelText palette={palette} title={`${COPY.verdict.firstTry(firstTryRight, all.length)}`}>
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
        {all
          .filter((m) => missed[m.id])
          .map((m) => (
            <li key={`miss-${m.id}`}>{m.lesson}</li>
          ))}
      </ul>
      <p>
        Two more habits protect you even when a fake gets through: a different strong password for every account (a
        password manager makes that easy), and two-step sign-in, so a stolen password alone isn&apos;t enough.
      </p>
      {!challenge && !done.fakes && <p style={{ color: palette.text }}>{COPY.again}</p>}
    </PanelText>
  );

  const inboxIntro = (
    <PanelText palette={palette} title={COPY.intro.title}>
      <p>
        {audience === "adult" ? COPY.intro.adult : COPY.intro.teen} {COPY.intro.body}
      </p>
      <p>{COPY.intro.how}</p>
    </PanelText>
  );

  let panel: React.ReactNode;
  if (open) {
    panel = messagePanel(open);
  } else if (left === 0 && !challenge) {
    panel = summary;
  } else {
    panel = (
      <>
        {inboxIntro}
        {/* In 3D the phone is a picture: here is the inbox as buttons, beside it on a wide screen. */}
        {view === "3d" && !locked && (
          <div className="rounded-xl border p-2" style={{ borderColor: palette.line }}>
            <MessageList {...viewProps} />
          </div>
        )}
      </>
    );
  }

  if (challenge) {
    const C = COPY.challenge;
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

  const predict = challenge ? undefined : (
    <PredictCard
      palette={palette}
      question={COPY.predict.question}
      options={COPY.predict.options}
      picked={guess}
      onPick={setGuess}
      answer={urgentSeen ? COPY.predict.answer : null}
      explain={COPY.predict.explain}
      missed={urgentSeen && !guess}
    />
  );

  const task = (id: string, label: string): SceneTask => ({ id, label, done: !!done[id], proof: proofs[id] });
  const tasks: SceneTask[] = challenge
    ? []
    : [
        task("checked-fake", COPY.tasks.checkedFake),
        task("urgent-real", COPY.tasks.urgentReal),
        task("fakes", COPY.tasks.fakes),
      ];

  /* The step's buttons, on the stage, and the line above it ---------------- */

  const A = COPY.actions;
  let actions: React.ReactNode = null;
  let prompt: string | null = null;
  if (challenge && phase !== "running") {
    prompt = COPY.prompts.challenge;
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={startChallenge}>
        {phase === "ready" ? <Play className="h-4 w-4" aria-hidden /> : <RotateCcw className="h-4 w-4" aria-hidden />}
        {phase === "ready" ? "Start the clock" : "New round"}
      </SceneButton>
    );
  } else if (open && !sorted[open.id]) {
    const check = needsCheck(open.id);
    const lockText = sortHeld ? A.guessFirst : check ? A.checkFirst : null;
    prompt = proving ? COPY.prompts.proof : sortHeld ? COPY.prompts.guess : check ? COPY.prompts.check : COPY.prompts.sort;
    actions = (
      <>
        {!senderShown[open.id] && (
          <SceneButton palette={palette} onClick={() => onSender(open.id)}>
            <AtSign className="h-4 w-4" aria-hidden />
            {A.sender}
          </SceneButton>
        )}
        {open.link && !linkShown[open.id] && (
          <SceneButton palette={palette} onClick={() => onLink(open.id)}>
            <Link2 className="h-4 w-4" aria-hidden />
            {A.link}
          </SceneButton>
        )}
        {!challenge && !proving && !pressureShown[open.id] && (
          <SceneButton palette={palette} onClick={() => onPressure(open.id)}>
            <Zap className="h-4 w-4" aria-hidden />
            {A.pressure}
          </SceneButton>
        )}
        <SceneButton palette={palette} onClick={() => onSort(open.id, "real")} disabled={!!lockText} lockedReason={lockText}>
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {A.real}
        </SceneButton>
        <SceneButton palette={palette} onClick={() => onSort(open.id, "fake")} disabled={!!lockText} lockedReason={lockText}>
          <Trash2 className="h-4 w-4" aria-hidden />
          {A.fake}
        </SceneButton>
      </>
    );
  } else if (left > 0) {
    prompt = proving ? COPY.prompts.proof : COPY.prompts.open;
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={onNext}>
        <ArrowRight className="h-4 w-4" aria-hidden />
        {open ? A.next : A.openNext}
      </SceneButton>
    );
  } else if (!challenge) {
    prompt = done.fakes ? COPY.prompts.allDone : COPY.prompts.again;
    actions = (
      <>
        {open && (
          <SceneButton palette={palette} onClick={() => setOpenId(null)}>
            {A.results}
          </SceneButton>
        )}
        <SceneButton palette={palette} tone={done.fakes ? "default" : "primary"} onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {A.startOver}
        </SceneButton>
      </>
    );
  }

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {score.sorted} of {all.length} sorted
        {score.sorted > 0 && !challenge ? `, ${firstTryRight} right the first time` : ""}
      </span>
      {!challenge && score.sorted > 0 && (
        <SceneButton palette={palette} className="ml-auto" onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {A.startOver}
        </SceneButton>
      )}
    </>
  );

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title}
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
      hint={challenge ? null : { onShow: showMe }}
      takeaway={COPY.takeaway}
      proveIt={challenge ? null : { onStart: proveIt }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : (
        <>
          {view === "3d" ? (
            <Fake3D {...viewProps} />
          ) : (
            <>
              <FakeFlat {...viewProps} />
              {/* Room for the action bar, so it never covers the message. */}
              {actions && <div className="h-24" aria-hidden style={{ background: palette.bg }} />}
            </>
          )}
          {challenge && <ChallengeHud palette={palette} challenge={game} onHint={onHint} hintLabel={COPY.challenge.hint} />}
        </>
      )}
    </SceneFrame>
  );
}
