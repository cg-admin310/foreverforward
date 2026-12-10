"use client";

// Subnet It: set up the LAN for a LAN party. Five rigs on one switch, a
// router, and a guest Wi-Fi for spectators. Three things are wrong: a late
// rig set up for someone else's network, two rigs set to one address, and
// guests who can reach the tournament rigs. Every fix is proved with a ping.
//
// With `config.challenge`, it's a timed round on the shared challenge rules:
// a new broken LAN each round, fix it all, then test it.

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Play, Radio, RotateCcw, ShieldCheck, X } from "lucide-react";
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
import { ChallengeHud, ChallengePanel, useChallenge } from "../challenge";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { COPY, nameOf } from "./copy";
import {
  PREFIX,
  RIGS,
  cleanLan,
  guidedPuzzle,
  ip,
  ipOf,
  isDevice,
  isRig,
  judgeSave,
  onLan,
  ping,
  problemNode,
  problems,
  puzzleFor,
  resolve,
  type DeviceId,
  type GuestMode,
  type Lan,
  type NodeId,
  type Problem,
  type Puzzle,
  type RigId,
  type RigSetting,
} from "./model";
import { NodeCard, PingConsole, PingTargets } from "./panel";
import { SubnetFlat, type PingShown, type SubnetViewProps } from "./view-flat";

const Subnet3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

type TaskId = "late-rig" | "clash" | "guest-net";
const ORDER: TaskId[] = ["late-rig", "clash", "guest-net"];
/** Challenge rounds and "Prove it" runs draw their puzzles from different numbers, so they never repeat each other. */
const ROUND_SEED = 100;
const PROVE_SEED = 7;

/** One line on what's still broken. */
function problemText(p: Problem, lan: Lan): string {
  const R = COPY.problem;
  if (p.kind === "clash") return R.clash(nameOf(p.rig), nameOf(p.holder));
  if (p.kind === "other-net") return R.otherNet(nameOf(p.rig), ip(lan.rigs[p.rig].net, lan.rigs[p.rig].host));
  return R.guest;
}

export default function SubnetItScene({ config, brand, palette, onEvent }: SceneProps) {
  const challengeMode = config.challenge === true;
  const { view, setView, support } = useSceneView();
  const game = useChallenge(onEvent);

  // The broken LAN being fixed, and its current settings.
  const [puzzle, setPuzzle] = useState<Puzzle>(guidedPuzzle);
  const [lan, setLan] = useState<Lan>(() => (challengeMode ? cleanLan() : guidedPuzzle().lan));
  const net = useMemo(() => resolve(lan), [lan]);
  /** The lab's own puzzle (Rig 5 on 192.168.2.15): the guess card is about it. */
  const [guided, setGuided] = useState(true);

  const [selected, setSelected] = useState<NodeId | null>(null);
  const [pingFrom, setPingFrom] = useState<DeviceId | null>(null);
  const [lastPing, setLastPing] = useState<PingShown | null>(null);
  const pingSeq = useRef(0);
  const [draft, setDraft] = useState<{ rig: RigId; setting: RigSetting } | null>(null);
  const [guestDraft, setGuestDraft] = useState<GuestMode | null>(null);
  const [hint, setHint] = useState<NodeId[]>([]);

  const [done, setDone] = useState<Partial<Record<TaskId, string>>>({});
  const [guess, setGuess] = useState<string | null>(null);
  // The guess is answered by the first ping to or from the late rig while it's still on the wrong network.
  const [predictSeen, setPredictSeen] = useState(false);
  // After guests get their own network: a guest ping that failed, and a rig ping that worked.
  const [guestProof, setGuestProof] = useState<{ blocked: string | null; rigs: [string, string] | null }>({ blocked: null, rigs: null });
  // "I know this. Prove it": a fresh LAN, no help, one test.
  const [fast, setFast] = useState(false);
  const proveRuns = useRef(0);
  // The challenge's hint: glows the first thing still broken.
  const [hintOn, setHintOn] = useState(false);

  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const noticeSeq = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => {
    noticeSeq.current += 1;
    setNotice({ id: noticeSeq.current, tone, text });
    if (tone === "wrong") cue("wrong");
  };

  const running = challengeMode && game.phase === "running";
  // The challenge's start and end screens are for looking, not changing.
  const locked = challengeMode && !running;
  // A wrong move costs time in the challenge, and only says why in practice.
  const wrongMove = (text: string) => {
    say("wrong", text);
    if (running) game.wrong();
  };

  const mark = (id: TaskId, proof: string) => {
    if (challengeMode || done[id]) return;
    setDone((d) => (d[id] ? d : { ...d, [id]: proof }));
    onEvent?.({ type: "task", id });
  };
  const nextTask = challengeMode ? null : (ORDER.find((id) => !done[id]) ?? null);
  const late = puzzle.late;
  const lateName = nameOf(late);
  const [pairA, pairB] = puzzle.pair;
  const pairFixed = onLan(net[pairA]) && onLan(net[pairB]);
  const lateFixed = onLan(net[late]);
  // A rig to ping the late rig against: the first other rig that's working.
  const buddy = RIGS.find((id) => id !== late && onLan(net[id])) ?? "router";

  const clearSelection = () => {
    setSelected(null);
    setPingFrom(null);
    setDraft(null);
    setGuestDraft(null);
    setHint([]);
  };

  const loadPuzzle = (p: Puzzle) => {
    setPuzzle(p);
    setLan(p.lan);
    setLastPing(null);
    setGuestProof({ blocked: null, rigs: null });
    clearSelection();
  };

  /* ---------------------------------------------------------------------- */

  const P = COPY.predict;
  const answerShown = predictSeen || lateFixed || !!done["late-rig"];

  const runPing = (from: DeviceId, to: DeviceId) => {
    if (from === to) {
      say("info", COPY.notices.pingSelf);
      return;
    }
    const r = ping(net, from, to);
    pingSeq.current += 1;
    setLastPing({ ...r, n: pingSeq.current });
    setPingFrom(null);
    setHint([]);
    const N = COPY.notices;
    const A = nameOf(from);
    const B = nameOf(to);
    if (guided && (from === late || to === late) && !lateFixed) setPredictSeen(true);

    let tone: SceneNotice["tone"] = "info";
    let text: string;
    switch (r.why) {
      case "ok": {
        // A guest reaching a rig works, and that's the problem.
        const guestReach = lan.guest !== "apart" && ((from === "phone" && isRig(to)) || (to === "phone" && isRig(from)));
        if (guestReach) text = N.pingGuestOpen(isRig(to) ? B : A);
        else {
          tone = "ok";
          text = N.pingReply(A, B);
        }
        break;
      }
      case "other-host":
        text = N.pingOtherHost(nameOf(r.replier!), B, r.address);
        break;
      case "dropped":
        text = N.pingDropped(A);
        break;
      case "other-net":
        text = N.pingOtherNet(A, B, `${PREFIX}.${net[from].net}`, `${PREFIX}.${net[to].net}`);
        break;
      case "guest-wall":
        text = N.pingGuestWall(A, B);
        break;
      default:
        text = N.pingNobody(r.address);
    }

    // The checklist, in practice only: each fix ticks when a ping proves it.
    if (!challengeMode && !fast) {
      if (!done["late-rig"] && (from === late || to === late) && r.why === "ok" && lateFixed && from !== "phone" && to !== "phone") {
        const other = from === late ? to : from;
        const said = guided ? predictionProof(P.options, guess, P.answer) : null;
        mark("late-rig", [COPY.proofs.late(lateName, puzzle.lateFrom, ipOf(net[late]), nameOf(other), r.ms), said].filter(Boolean).join(" "));
        tone = "ok";
        text = N.lateFixed(lateName);
      }
      const inPair = (id: DeviceId) => id === pairA || id === pairB;
      if (!done.clash && pairFixed && (inPair(from) || inPair(to)) && r.why === "ok" && from !== "phone" && to !== "phone") {
        // The rig that was moved off the shared address (or the second, if both were).
        const moved = ipOf(net[pairB]) !== puzzle.shared ? pairB : pairA;
        mark("clash", COPY.proofs.clash(nameOf(pairA), nameOf(pairB), puzzle.shared, nameOf(moved), ipOf(net[moved])));
        tone = "ok";
        text = N.clashFixed;
      }
      if (!done["guest-net"] && lan.guest === "apart") {
        const next = { ...guestProof };
        if (from === "phone" && (isRig(to) || to === "router") && !r.reply) next.blocked = B;
        if (isRig(from) && isRig(to) && r.why === "ok") next.rigs = [A, B];
        const changed = next.blocked !== guestProof.blocked || next.rigs !== guestProof.rigs;
        if (changed) setGuestProof(next);
        if (next.blocked && next.rigs) {
          mark("guest-net", COPY.proofs.guest(next.blocked, next.rigs[0], next.rigs[1]));
          tone = "ok";
          text = N.guestDone;
        } else if (changed && next.blocked && !guestProof.blocked) {
          tone = "ok";
          text = `${text} ${N.guestHalf}`;
        } else if (changed && next.rigs && !guestProof.rigs) {
          text = `${text} ${N.guestHalfRigs}`;
        }
      }
    }
    say(tone, text);
  };

  const saveRig = (rig: RigId, setting: RigSetting) => {
    const N = COPY.notices;
    const { verdict, after, holder } = judgeSave(lan, rig, setting);
    if (!after) {
      wrongMove(verdict === "bad-range" ? N.saveRange : N.saveReserved);
      return;
    }
    const wasFine = onLan(net[rig]);
    const clashBefore = !pairFixed;
    setLan(after);
    setDraft(null);
    setPingFrom(null);
    setHint([]);
    const now = resolve(after);
    const r = now[rig];
    const name = nameOf(rig);
    if (verdict === "other-net") return wrongMove(N.saveOtherNet(ipOf(r), `${PREFIX}.${r.net}`));
    if (verdict === "router") return wrongMove(N.saveRouter);
    if (verdict === "taken") return wrongMove(N.saveTaken(holder ? nameOf(holder) : COPY.names.router));
    // A good address, but on a rig that was fine while the clash is still there.
    const stillClash = !(onLan(now[pairA]) && onLan(now[pairB]));
    if (!challengeMode && !fast && wasFine && clashBefore && stillClash && rig !== pairA && rig !== pairB && rig !== late) {
      return wrongMove(N.saveNotInClash(name));
    }
    say("ok", setting.mode === "auto" ? N.saveAuto(name, ipOf(r)) : N.saveFine(name, ipOf(r)));
  };

  const applyGuest = (mode: GuestMode) => {
    const N = COPY.notices;
    setLan({ ...lan, guest: mode });
    setGuestDraft(null);
    setGuestProof({ blocked: null, rigs: null });
    setHint([]);
    if (mode === "apart") say("ok", N.guestApart);
    else wrongMove(mode === "high" ? N.guestHigh : mode === "password" ? N.guestPassword : N.guestSame);
  };

  // A tap in either view: pick a thing, or (while pinging) send the ping to it.
  const onPick = (id: NodeId) => {
    if (locked) return;
    if (pingFrom) {
      if (id === pingFrom) {
        setPingFrom(null);
        return;
      }
      if (!isDevice(id)) {
        say("info", COPY.notices.switchTap);
        return;
      }
      runPing(pingFrom, id);
      return;
    }
    if (id !== selected) {
      setDraft(null);
      setGuestDraft(null);
    }
    setSelected(id);
    setHint((h) => (h.includes(id) ? h : []));
  };

  const onMiss = () => {
    if (pingFrom) setPingFrom(null);
    else setSelected(null);
  };

  /* ---------------------------------------------------------------------- */

  // Test the whole LAN at once: the challenge's finish, and "Prove it".
  const testLan = () => {
    const left = problems(lan);
    if (!left.length) {
      if (running) {
        say("ok", COPY.notices.checkPass);
        game.win();
        return;
      }
      if (fast) {
        const R = COPY.proofs;
        mark("late-rig", R.fastLate(lateName, puzzle.lateFrom));
        mark("clash", R.fastClash(puzzle.shared));
        mark("guest-net", R.fastGuest);
        setFast(false);
        say("ok", COPY.notices.provePass);
      }
      return;
    }
    const why = problemText(left[0], lan);
    if (running) {
      wrongMove(why);
      return;
    }
    if (fast) {
      setFast(false);
      say("wrong", COPY.notices.proveFail(why));
    }
  };

  const startProve = () => {
    proveRuns.current += 1;
    loadPuzzle(puzzleFor(PROVE_SEED + proveRuns.current));
    setGuided(false);
    setFast(true);
    say("info", COPY.notices.proveStart);
  };

  const startRound = () => {
    // The shared clock moves to the next round on start; this draws that round's LAN.
    loadPuzzle(puzzleFor(ROUND_SEED + game.round + 1));
    setGuided(false);
    setHintOn(false);
    setNotice(null);
    game.start();
  };

  const left = problems(lan);
  const challengeHint = () => {
    setHintOn(true);
    const p = left[0];
    if (!p) return;
    setHint([problemNode(p)]);
    setSelected(problemNode(p));
  };

  /* ---------------------------------------------------------------------- */

  // "Show me": point at the next thing to do.
  const H = COPY.hints;
  const showHint = () => {
    if (fast) {
      setFast(false);
      say("info", COPY.notices.proveHint);
      return;
    }
    if (nextTask === "late-rig") {
      if (guided && !guess && !predictSeen && !lateFixed) return say("info", H.guess);
      setSelected(late);
      setPingFrom(null);
      setHint([late]);
      const r = net[late];
      if (lateFixed) return say("info", H.proveLate(lateName));
      if (guided && !predictSeen) return say("info", H.pingLate(lateName, nameOf(buddy)));
      if (r.dropped) return say("info", H.clash(nameOf(r.clashWith ?? "router"), lateName, ipOf(r)));
      return say("info", H.fixLate(lateName, String(r.net)));
    }
    if (nextTask === "clash") {
      setPingFrom(null);
      if (!pairFixed) {
        const dropped = net[pairB].dropped ? pairB : net[pairA].dropped ? pairA : pairB;
        const keeper = dropped === pairA ? pairB : pairA;
        setSelected(dropped);
        setHint([keeper, dropped]);
        return say("info", H.clash(nameOf(keeper), nameOf(dropped), ipOf(net[dropped])));
      }
      setSelected(pairB);
      setHint([pairB]);
      return say("info", H.proveClash(nameOf(pairB)));
    }
    if (nextTask === "guest-net") {
      setPingFrom(null);
      if (lan.guest !== "apart") {
        setSelected("wifi");
        setHint(["wifi"]);
        return say("info", H.guest);
      }
      if (!guestProof.blocked) {
        setSelected("phone");
        setHint(["phone"]);
        return say("info", H.guestPhone);
      }
      const a = RIGS.find((id) => onLan(net[id])) ?? "r1";
      setSelected(a);
      setHint([a]);
      return say("info", H.guestRigs);
    }
    say("info", H.explore);
  };

  /* ---------------------------------------------------------------------- */

  const T = COPY.tasks;
  const tasks: SceneTask[] = challengeMode
    ? []
    : [
        { id: "late-rig", label: T.late(lateName), done: !!done["late-rig"], proof: done["late-rig"] },
        { id: "clash", label: T.clash, done: !!done.clash, proof: done.clash },
        { id: "guest-net", label: T.guest, done: !!done["guest-net"], proof: done["guest-net"] },
      ];

  const predict =
    guided && !challengeMode && !fast ? (
      <PredictCard
        palette={palette}
        question={P.question}
        options={P.options}
        picked={guess}
        onPick={setGuess}
        answer={answerShown ? P.answer : null}
        explain={P.explain}
        missed={answerShown && !guess}
        next={P.next}
      />
    ) : null;

  // The next thing to do, in one line.
  const PR = COPY.prompts;
  let prompt: string;
  if (pingFrom) prompt = PR.picking(nameOf(pingFrom));
  else if (challengeMode) prompt = game.phase === "ready" ? PR.challengeReady : running ? PR.challengeRun : PR.challengeDone;
  else if (fast) prompt = PR.prove;
  else if (nextTask === "late-rig") {
    if (guided && !guess && !predictSeen && !lateFixed) prompt = PR.guess;
    else if (lateFixed) prompt = PR.proveLate(lateName);
    else if (guided && !predictSeen) prompt = PR.pingLate(lateName, nameOf(buddy));
    else prompt = PR.fixLate(lateName);
  } else if (nextTask === "clash") prompt = pairFixed ? PR.proveClash(nameOf(pairB)) : PR.clash;
  else if (nextTask === "guest-net") prompt = lan.guest !== "apart" ? PR.guest : PR.guestPings;
  else prompt = PR.explore;

  /* ---------------------------------------------------------------------- */

  const editingDraft = draft && draft.rig === selected ? draft.setting : null;
  const body = (
    <>
      {selected ? (
        <NodeCard
          palette={palette}
          node={selected}
          net={net}
          lan={lan}
          draft={editingDraft}
          onDraft={(s) => isRig(selected) && setDraft({ rig: selected, setting: s })}
          onSave={(s) => isRig(selected) && saveRig(selected, s)}
          guestDraft={guestDraft}
          onGuestDraft={setGuestDraft}
          onGuestApply={applyGuest}
          locked={locked}
        />
      ) : (
        <PanelText palette={palette} title={COPY.panel.introTitle}>
          <p>{COPY.panel.intro1}</p>
          <p>{COPY.panel.intro2}</p>
        </PanelText>
      )}
      {pingFrom && <PingTargets palette={palette} from={pingFrom} net={net} onPing={(to) => runPing(pingFrom, to)} />}
      {lastPing && !pingFrom && <PingConsole palette={palette} ping={lastPing} />}
    </>
  );

  const panel = challengeMode ? (
    <ChallengePanel
      palette={palette}
      challenge={{ ...game, start: startRound }}
      title={COPY.challenge.title}
      rules={
        <>
          <p>{COPY.challenge.rules1}</p>
          <p>{COPY.challenge.rules2}</p>
        </>
      }
      running={
        <div className="space-y-4">
          <PanelText palette={palette} title={COPY.challenge.runningTitle}>
            <p>{COPY.challenge.running(left.length)}</p>
            {hintOn && left[0] && <p style={{ color: palette.signal }}>{H.challenge(problemText(left[0], lan))}</p>}
          </PanelText>
          {body}
        </div>
      }
      wonBody={
        <>
          <p>{COPY.challenge.won}</p>
          <p>{COPY.challenge.wonHow}</p>
        </>
      }
      failedBody={<p>{COPY.challenge.failed(left.length ? left.map((p) => problemText(p, lan)).join(" ") : COPY.problem.guest)}</p>}
      onHint={challengeHint}
    />
  ) : (
    <div className="space-y-4">{body}</div>
  );

  // The step's own buttons, on the stage.
  const A = COPY.actions;
  const pingable = isDevice(selected) && !locked;
  const actions = (
    <>
      {challengeMode && game.phase !== "running" && (
        <SceneButton palette={palette} tone="primary" onClick={startRound}>
          {game.phase === "ready" ? <Play className="h-4 w-4" aria-hidden /> : <RotateCcw className="h-4 w-4" aria-hidden />}
          {game.phase === "ready" ? A.start : A.newRound}
        </SceneButton>
      )}
      {pingFrom ? (
        <SceneButton palette={palette} onClick={() => setPingFrom(null)}>
          <X className="h-4 w-4" aria-hidden />
          {COPY.panel.pingCancel}
        </SceneButton>
      ) : (
        pingable &&
        isDevice(selected) && (
          <SceneButton palette={palette} tone={fast || running ? "default" : "primary"} onClick={() => setPingFrom(selected)}>
            <Radio className="h-4 w-4" aria-hidden />
            {COPY.panel.pingFrom(nameOf(selected))}
          </SceneButton>
        )
      )}
      {(fast || running) && !pingFrom && (
        <SceneButton palette={palette} tone="primary" onClick={testLan}>
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {A.test}
        </SceneButton>
      )}
    </>
  );
  const hasActions = (challengeMode && game.phase !== "running") || !!pingFrom || pingable || fast || running;

  const viewProps: SubnetViewProps = {
    lan,
    net,
    palette,
    brand,
    selected,
    pingFrom,
    lastPing,
    hint,
    reducedMotion: support.reducedMotion,
    clockShown: running,
    onPick,
    onMiss,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={COPY.title}
      view={view}
      onViewChange={setView}
      canUse3D={support.webgl}
      panel={panel}
      predict={predict}
      notice={notice}
      actions={hasActions ? actions : null}
      prompt={prompt}
      why={COPY.why}
      takeaway={COPY.takeaway}
      hint={challengeMode ? null : { onShow: showHint }}
      proveIt={challengeMode ? null : { onStart: startProve }}
      tasks={tasks}
      share={challengeMode ? null : { headline: COPY.share.headline, detail: COPY.share.detail }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? (
        <SceneLoading />
      ) : (
        <>
          {view === "3d" ? <Subnet3D {...viewProps} /> : <SubnetFlat {...viewProps} />}
          {challengeMode && <ChallengeHud palette={palette} challenge={game} onHint={challengeHint} />}
        </>
      )}
    </SceneFrame>
  );
}

