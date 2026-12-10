"use client";

// "Fast Forward": set one or two choices, guess what happens, then move time
// forward and watch the lines grow apart (see model.ts). The course picks the
// situation with `config.setting` (a payday move, a debt list, a fee, days
// missed, five roads...). Unknown or missing: "money-forward-paycheck".
//
// Moving time never ticks anything. Each checklist item is a question
// answered with a reason, or a target set and locked in. A wrong answer says
// why and counts as a miss; an item ticks only when it was right the first
// time, so "Start over" is the way to a clean run. "Prove it" is that clean
// run, cold: all three right first time, with no need to move time first.
// A chart reads best flat, so this lab has no 3D view: the chart sits on a
// tablet on a lit desk instead (view-flat.tsx), and the guess is a sticky
// note (guess-note.tsx).

import { useMemo, useRef, useState } from "react";
import { ArrowDown, FastForward, RotateCcw } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, type SceneNotice, type SceneTask } from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { callDomId, FastFlat, type CallView, type FastViewProps } from "./view-flat";
import { initialChoices, meets, settingFor, stepFor, type Choices, type Decision, type FFSetting, type Model } from "./model";
import { COPY } from "./copy";
import { GuessNote } from "./guess-note";

export default function FastForwardScene(props: SceneProps) {
  const setting = settingFor(props.config);
  // Keyed, so a change of setting starts clean.
  return <Lab key={setting.id} setting={setting} {...props} />;
}

function Lab({ setting, brand, palette, onEvent }: SceneProps & { setting: FFSetting }) {
  const [choices, setChoices] = useState<Choices>(() => initialChoices(setting));
  const model = useMemo(() => setting.model(choices), [setting, choices]);
  const [step, setStep] = useState(0);
  /** The furthest point reached on this axis: a question stays open after moving back. */
  const [seen, setSeen] = useState(0);

  const [guess, setGuess] = useState<string | null>(null);
  const [reveal, setReveal] = useState<{ answer: string; explain: string; missed: boolean } | null>(null);

  const [answered, setAnswered] = useState<Record<string, Choices>>({});
  const [missed, setMissed] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, string>>({});
  const [wrong, setWrong] = useState(0);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const [proving, setProving] = useState(false);
  const [hinted, setHinted] = useState<string | null>(null);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const noticeId = useRef(0);
  const say = (tone: SceneNotice["tone"], text: string) => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, tone, text });
  };

  const mark = (id: string, proof: string) => {
    if (done[id]) return false;
    setDone((d) => ({ ...d, [id]: true }));
    setProofs((p) => ({ ...p, [id]: proof }));
    onEvent?.({ type: "task", id });
    return true;
  };

  /* Time ------------------------------------------------------------------ */

  const predict = setting.predict;

  const goTo = (s: number, m: Model = model, c: Choices = choices) => {
    const clamped = Math.max(0, Math.min(m.axis.steps, Math.round(s)));
    setStep(clamped);
    setSeen((v) => Math.max(v, clamped));
    if (hinted === "slider") setHinted(null);
    // The guess is answered the first time its point is reached with its choices set.
    if (!reveal && !proving && meets(c, predict.needs) && clamped >= stepFor(predict.at, c, m)) {
      setReveal({ answer: predict.answer(c), explain: predict.explain(c), missed: !guess });
    }
  };

  const onChoose = (control: string, option: string) => {
    const next = { ...choices, [control]: option };
    const m = setting.model(next);
    setChoices(next);
    if (hinted === "controls") setHinted(null);
    // A different time axis (a car loan to a home loan) starts again from now.
    if (m.axis.steps !== model.axis.steps || m.axis.name(1) !== model.axis.name(1)) {
      setStep(0);
      setSeen(0);
    } else {
      goTo(step, m, next);
    }
  };

  /* Questions -------------------------------------------------------------- */

  const askChoices = (d: Decision): Choices => ({ ...choices, ...(d.needs ?? {}) });

  const lockedReason = (d: Decision): string | null => {
    if (proving) return null;
    if (!meets(choices, d.needs)) return d.needsLabel ?? COPY.prompts.choose;
    const need = stepFor(d.needStep, askChoices(d), model);
    if (seen < need) return COPY.stage.locked.step(model.axis.name(need).replace(/ \(.*\)$/, ""));
    return null;
  };

  /** After a right answer: tick what's earned. */
  const settle = (d: Decision, c: Choices, nextAnswered: Record<string, Choices>, nextMissed: Record<string, boolean>, w: number) => {
    if (proving) {
      if (!setting.tasks.every((t) => nextAnswered[t.id])) return false;
      if (w > 0) {
        say("wrong", COPY.verdict.proofMiss(w));
        cue("wrong");
        return true;
      }
      let ticked = false;
      for (const t of setting.tasks) ticked = mark(t.id, `${COPY.provedPrefix} ${lowerFirst(t.proof(nextAnswered[t.id]))}`) || ticked;
      setProving(false);
      return ticked;
    }
    if (nextMissed[d.id]) return false;
    return mark(d.id, d.proof(c));
  };

  const answer = (d: Decision, ok: boolean, why: string, result: string) => {
    if (answered[d.id]) return;
    const c = d.check ? choices : askChoices(d);
    if (!ok) {
      setMissed((m) => ({ ...m, [d.id]: true }));
      setWrong((x) => x + 1);
      say("wrong", why);
      cue("wrong");
      return;
    }
    const nextAnswered = { ...answered, [d.id]: c };
    setAnswered(nextAnswered);
    setResults((r) => ({ ...r, [d.id]: result }));
    setHinted(null);
    const first = !missed[d.id];
    say("ok", first ? why : `${COPY.verdict.rightAgain} ${why}`);
    if (!settle(d, c, nextAnswered, missed, wrong)) cue("right");
  };

  const onPick = (id: string, option: string) => {
    const d = setting.tasks.find((t) => t.id === id);
    if (!d?.options || lockedReason(d)) return;
    const o = d.options(askChoices(d)).find((x) => x.id === option);
    if (!o) return;
    answer(d, o.right, o.why, `${o.label}. ${o.why}`);
  };

  const onLock = (id: string) => {
    const d = setting.tasks.find((t) => t.id === id);
    if (!d?.check || lockedReason(d)) return;
    if (!meets(choices, d.needs)) {
      setHinted("controls");
      say("info", d.needsLabel ?? COPY.prompts.choose);
      return;
    }
    const r = d.check(choices);
    answer(d, r.ok, r.why, r.why);
  };

  const clear = () => {
    setAnswered({});
    setMissed({});
    setResults({});
    setWrong(0);
    setHinted(null);
    setStep(0);
    setSeen(0);
  };

  const startOver = () => {
    clear();
    setProving(false);
  };

  const proveIt = () => {
    clear();
    setProving(true);
    say("info", COPY.prompts.proof);
  };

  /* What comes next, and "Show me" ---------------------------------------- */

  const allDone = setting.tasks.every((t) => done[t.id]);
  const nextCall = setting.tasks.find((t) => !done[t.id] && !answered[t.id]);
  const nextNeed = nextCall ? stepFor(nextCall.needStep, askChoices(nextCall), model) : 0;
  const needsGuess = !proving && !guess && !reveal;

  const scrollToCall = (id: string) => {
    const el = document.getElementById(callDomId(setting.id, id));
    if (!el) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  };

  const showMe = () => {
    if (needsGuess) {
      say("info", COPY.prompts.guess);
      return;
    }
    if (!nextCall) {
      if (!allDone) say("info", COPY.prompts.clean);
      return;
    }
    if (!proving && !meets(choices, nextCall.needs)) {
      setHinted("controls");
      say("info", nextCall.needsLabel ?? COPY.prompts.choose);
      return;
    }
    if (!proving && seen < nextNeed) {
      setHinted("slider");
      say("info", COPY.prompts.move(model.axis.name(nextNeed).replace(/ \(.*\)$/, "")));
      return;
    }
    setHinted(nextCall.id);
    scrollToCall(nextCall.id);
    say("info", nextCall.hint);
  };

  /* What's on screen -------------------------------------------------------- */

  let prompt: string;
  if (proving) prompt = COPY.prompts.proof;
  else if (allDone) prompt = COPY.prompts.done;
  else if (needsGuess) prompt = COPY.prompts.choose;
  else if (!nextCall) prompt = COPY.prompts.clean;
  else if (!meets(choices, nextCall.needs)) prompt = nextCall.needsLabel ?? COPY.prompts.choose;
  else if (seen < nextNeed) prompt = (setting.kid ? COPY.kidPrompts : COPY.prompts).move(model.axis.name(nextNeed).replace(/ \(.*\)$/, ""));
  else if (nextCall.check) prompt = COPY.prompts.set;
  else prompt = setting.kid ? COPY.kidPrompts.answer : COPY.prompts.answer;

  let actions: React.ReactNode = null;
  if (nextCall && !allDone && !needsGuess && (proving || meets(choices, nextCall.needs))) {
    actions =
      !proving && seen < nextNeed ? (
        <SceneButton palette={palette} tone="primary" onClick={() => goTo(nextNeed)}>
          <FastForward className="h-4 w-4" aria-hidden />
          {COPY.prompts.move(model.axis.name(nextNeed).replace(/ \(.*\)$/, "")).replace(/\.$/, "")}
        </SceneButton>
      ) : (
        <SceneButton palette={palette} tone="primary" onClick={() => scrollToCall(nextCall.id)}>
          <ArrowDown className="h-4 w-4" aria-hidden />
          {COPY.actions.answer}
        </SceneButton>
      );
  }

  const calls: CallView[] = setting.tasks.map((d) => {
    const isDone = !!done[d.id];
    const isAnswered = !!answered[d.id];
    return {
      id: d.id,
      label: d.label,
      ask: d.ask,
      kind: d.check ? "set" : "pick",
      options: d.options && !isAnswered && !isDone ? d.options(askChoices(d)) : [],
      locked: isDone || isAnswered ? null : lockedReason(d),
      status: isDone ? "right" : isAnswered ? (missed[d.id] ? "missed" : "right") : "open",
      miss: !!missed[d.id],
      result: results[d.id] ?? (isDone ? proofs[d.id] ?? null : null),
    };
  });

  const answeredCount = setting.tasks.filter((t) => done[t.id] || answered[t.id]).length;
  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {COPY.toolbar(answeredCount, wrong)}
      </span>
      {(Object.keys(answered).length > 0 || wrong > 0 || step > 0) && (
        <SceneButton palette={palette} className="ml-auto" onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.actions.startOver}
        </SceneButton>
      )}
    </>
  );

  const panel = (
    <>
      {allDone ? (
        <PanelText palette={palette} title={COPY.panel.yoursTitle}>
          <p>{setting.yours}</p>
        </PanelText>
      ) : (
        <PanelText palette={palette} title={setting.title}>
          <p>{setting.intro}</p>
          <p style={{ color: palette.text }}>{setting.how}</p>
        </PanelText>
      )}
      <PanelText palette={palette} title={COPY.panel.notes}>
        <ul className="list-disc space-y-1 pl-5 text-[14px]">
          {model.notes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </PanelText>
    </>
  );

  const predictCard = proving ? null : (
    <GuessNote
      palette={palette}
      question={predict.question}
      options={predict.options}
      picked={guess}
      onPick={setGuess}
      answer={reveal?.answer ?? null}
      explain={reveal?.explain}
      missed={!!reveal?.missed && !guess}
      next={
        meets(choices, predict.needs)
          ? COPY.prompts.move(model.axis.name(stepFor(predict.at, choices, model)).replace(/ \(.*\)$/, ""))
          : COPY.prompts.choose
      }
    />
  );

  const tasks: SceneTask[] = setting.tasks.map((t) => ({ id: t.id, label: t.label, done: !!done[t.id], proof: proofs[t.id] }));

  const viewProps: FastViewProps = {
    setting,
    model,
    palette,
    choices,
    step,
    calls,
    hinted,
    onChoose,
    onStep: (s) => goTo(s),
    onPick,
    onLock,
    room: !!actions,
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={setting.title}
      view="diagram"
      onViewChange={() => {}}
      canUse3D={false}
      flatOnly
      toolbar={toolbar}
      panel={panel}
      tasks={tasks}
      share={setting.share}
      why={setting.why}
      prompt={prompt}
      predict={predictCard}
      notice={notice}
      actions={actions}
      hint={{ onShow: showMe }}
      takeaway={setting.takeaway}
      proveIt={{ onStart: proveIt }}
      height="auto"
    >
      <FastFlat {...viewProps} />
    </SceneFrame>
  );
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
