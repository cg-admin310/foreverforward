"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AtSign, Link2, Play, RotateCcw, ShieldCheck, Timer, Trash2, Zap } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, SceneLoading, useSceneView, type SceneTask } from "../shared";
import type { SceneProps } from "../theme";
import { FakeFlat } from "./view-flat";
import { FAKE_IDS, MESSAGES, habits, scoreOf, shuffled, type Message, type Verdict } from "./model";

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

const BY_ID = new Map(MESSAGES.map((m) => [m.id, m]));
const DEFAULT_ORDER = MESSAGES.map((m) => m.id);

export default function SpotTheFakeScene({ config, brand, palette, onEvent }: SceneProps) {
  const challenge = config.challenge === true;
  const limit =
    typeof config.timeLimit === "number" && config.timeLimit >= 30 ? Math.round(config.timeLimit) : 150;
  const { view, setView, support } = useSceneView();

  const [order, setOrder] = useState<string[]>(DEFAULT_ORDER);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sorted, setSorted] = useState<Record<string, Verdict>>({});
  const [senderShown, setSenderShown] = useState<Record<string, boolean>>({});
  const [linkShown, setLinkShown] = useState<Record<string, boolean>>({});
  const [pressureShown, setPressureShown] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState<Record<string, boolean>>({});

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

  const messages = useMemo(() => order.map((id) => BY_ID.get(id)!), [order]);
  const locked = challenge && phase !== "running";

  const mark = (id: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    onEvent?.({ type: "task", id });
  };

  const onOpen = (id: string | null) => {
    if (locked && id) return;
    setOpenId(id);
  };

  const onSender = (id: string) => {
    if (locked) return;
    setSenderShown((s) => ({ ...s, [id]: true }));
    mark("sender");
  };

  const onLink = (id: string) => {
    if (locked || !BY_ID.get(id)?.link || linkShown[id]) return;
    setLinkShown((s) => ({ ...s, [id]: true }));
    mark("link");
  };

  const onPressure = (id: string) => {
    if (locked) return;
    setPressureShown((s) => ({ ...s, [id]: true }));
  };

  const onSort = (id: string, verdict: Verdict) => {
    if (locked || sorted[id]) return;
    const m = BY_ID.get(id)!;
    const next = { ...sorted, [id]: verdict };
    setSorted(next);
    const right = (verdict === "fake") === m.fake;
    const all = MESSAGES.every((x) => next[x.id]);
    if (challenge) {
      if (!right) {
        setWrongId(id);
        setPhase("lost");
        return;
      }
      if (all) {
        const seconds = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
        setElapsed(seconds);
        setPhase("won");
        onEvent?.({ type: "challenge-complete", seconds });
      }
      return;
    }
    if (all) mark("sort");
    if (FAKE_IDS.every((f) => next[f] === "fake")) mark("fakes");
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
    setOrder(shuffled(DEFAULT_ORDER, Math.random));
    setStartedAt(Date.now());
    setElapsed(0);
    setPhase("running");
  };

  const score = scoreOf(sorted);
  const left = MESSAGES.length - score.sorted;
  const open = openId ? BY_ID.get(openId) ?? null : null;

  // What the open message's side panel says: before sorting, how to check it;
  // after, what gave it away and what to do.
  const messagePanel = (m: Message) => {
    const v = sorted[m.id];
    if (!v) {
      return (
        <>
          <PanelText palette={palette} title="Real or fake?">
            <p>Before you decide, check three things: who really sent it, where any link really goes, and whether it&apos;s trying to rush you.</p>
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
                <SceneButton palette={palette} onClick={() => onPressure(m.id)} disabled={locked || pressureShown[m.id]}>
                  <Zap className="h-4 w-4" aria-hidden />
                  Spot the pressure
                </SceneButton>
              </div>
              {pressureShown[m.id] && m.pressure.length === 0 && (
                <p className="text-sm" style={{ color: palette.muted }}>
                  No pressure words in this one.
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <SceneButton palette={palette} onClick={() => onSort(m.id, "real")} disabled={locked}>
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                  Real
                </SceneButton>
                <SceneButton palette={palette} onClick={() => onSort(m.id, "fake")} disabled={locked}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Fake
                </SceneButton>
              </div>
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
            {m.address}. {m.addressNote}
          </p>
          {m.link && (
            <p>
              <span className="font-semibold" style={{ color: palette.text }}>
                Link:{" "}
              </span>
              {m.link.note}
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
    <PanelText palette={palette} title={`You got ${score.correct} of ${MESSAGES.length} right`}>
      <p>
        You caught {score.caught} of {FAKE_IDS.length} fakes.
      </p>
      <p className="font-semibold" style={{ color: palette.text }}>
        Your habits
      </p>
      <ul className="list-disc space-y-1 pl-5">
        {habits(sorted, senderShown, linkShown).map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <p>
        Two more habits protect you even when a fake gets through: a different strong password for every account (a
        password manager or a long passphrase makes that easy), and two-step verification, so a stolen password alone
        isn&apos;t enough.
      </p>
    </PanelText>
  );

  let panel: React.ReactNode;
  if (challenge && phase === "ready") {
    panel = (
      <PanelText palette={palette} title="Clear the inbox">
        <p>
          Sort all {MESSAGES.length} messages into real or fake in under {limit} seconds. One wrong call and the run is over.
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
    const wrong = wrongId ? BY_ID.get(wrongId) : null;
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
            You sorted {score.sorted} of {MESSAGES.length} before the clock ran out. Checking the sender first is the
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
          <p>No mistakes. You caught all {FAKE_IDS.length} fakes and kept every real message.</p>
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
            Texts, DMs and emails. Some are real and some are scams. Open each one, look for clues, and sort it into real
            or fake.
          </p>
          <p>
            {view === "3d"
              ? "Tap a message on the phone to open it. Tap the sender to see the real address, and hover the link to see where it goes."
              : "Open a message, check the sender and the link, then decide."}
          </p>
        </PanelText>
      </>
    );
  }

  const tasks: SceneTask[] = challenge
    ? []
    : [
        { id: "sender", label: "Check a sender's real address", done: !!done.sender },
        { id: "link", label: "Check where a link really goes", done: !!done.link },
        { id: "sort", label: "Sort every message", done: !!done.sort },
        { id: "fakes", label: "Catch every fake", done: !!done.fakes },
      ];

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {score.sorted} of {MESSAGES.length} sorted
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
      panel={panel}
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Fake3D {...viewProps} /> : <FakeFlat {...viewProps} />}
    </SceneFrame>
  );
}
