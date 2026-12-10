"use client";

// "Read It": a made-up document, read line by line (see model.ts). The course
// picks the document with `config.setting`: "credit-report" (Pull Your
// Report), "credit-report-full" (Credit Comeback) or "ai-letters" (the AI
// step in Pull Your Report). Unknown or missing: "credit-report".
//
// A line is called by picking what it is, never by tapping alone. A wrong
// call says why and counts as a miss; a checklist item ticks only when its
// lines were each called right the first time, so "Start over" is the way to
// a clean read. "Prove it" is that clean read, cold: every call right first
// time ticks all three. A document reads best flat, so this lab has no 3D view.

import { useMemo, useRef, useState } from "react";
import { ArrowRight, PenLine, RotateCcw } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, type SceneNotice, type SceneTask } from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { ReadFlat, type ReadViewProps } from "./view-flat";
import { allLines, isCalled, problemLines, reasonLabel, sectionOf, settingFor, type ReadSetting } from "./model";
import { COPY } from "./copy";

export default function ReadItScene(props: SceneProps) {
  const setting = settingFor(props.config);
  // Keyed, so a change of document starts a clean read.
  return <Reader key={setting.id} setting={setting} {...props} />;
}

function Reader({ setting, brand, palette, onEvent }: SceneProps & { setting: ReadSetting }) {
  const lines = useMemo(() => allLines(setting), [setting]);
  const byId = useMemo(() => new Map(lines.map((l) => [l.id, l])), [lines]);
  const problems = useMemo(() => problemLines(setting), [setting]);
  const pickTask = setting.tasks.find((t) => t.pickSection);

  const [openId, setOpenId] = useState<string | null>(null);
  const [called, setCalled] = useState<Record<string, string>>({});
  const [missed, setMissed] = useState<Record<string, boolean>>({});
  const [wrong, setWrong] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [pickMissed, setPickMissed] = useState(false);
  const [hinted, setHinted] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const [proving, setProving] = useState(false);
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

  const missedLine = (id: string, m: Record<string, boolean>) => {
    const l = byId.get(id);
    return !!m[id] || (!!l?.same && !!m[l.same]);
  };

  /** After a right call or a pick: tick whatever is now earned. */
  const settle = (c: Record<string, string>, m: Record<string, boolean>, p: string | null, pm: boolean, w: number) => {
    const earned = (t: ReadSetting["tasks"][number]) =>
      t.lines.every((id) => isCalled(byId.get(id)!, c) && !missedLine(id, m)) &&
      (!t.pickSection || (p === t.pickSection && !pm));
    let ticked = false;
    if (proving) {
      const complete = problems.every((l) => isCalled(l, c)) && (!pickTask || p === pickTask.pickSection);
      if (!complete) return false;
      if (w > 0) {
        say("wrong", COPY.verdict.proofMiss(w));
        cue("wrong");
        return true;
      }
      for (const t of setting.tasks) ticked = mark(t.id, `${COPY.provedPrefix} ${t.proof}`) || ticked;
      setProving(false);
      return ticked;
    }
    for (const t of setting.tasks) if (earned(t)) ticked = mark(t.id, t.proof) || ticked;
    return ticked;
  };

  const onOpen = (id: string) => {
    setOpenId((cur) => (cur === id ? null : id));
    if (hinted && hinted !== id) setHinted(null);
  };

  const onCall = (reason: string) => {
    const line = openId ? byId.get(openId) : null;
    if (!line || isCalled(line, called)) return;
    if (reason !== line.answer) {
      const m = { ...missed, [line.id]: true };
      setMissed(m);
      setWrong((w) => w + 1);
      say("wrong", `${COPY.verdict.wrongLine(reasonLabel(setting, reason))} ${line.why}`);
      cue("wrong");
      return;
    }
    const c = { ...called, [line.id]: reason };
    setCalled(c);
    setHinted(null);
    const first = !missedLine(line.id, missed);
    const fix = line.fix ? ` ${COPY.verdict.fixed} "${line.fix}"` : "";
    say("ok", first ? `${line.why}${fix}` : `${COPY.verdict.rightAgain}${fix}`);
    if (!settle(c, missed, picked, pickMissed, wrong)) cue("right");
  };

  const onPick = (sectionId: string) => {
    const sec = setting.sections.find((s) => s.id === sectionId);
    if (!sec?.pick || picked === sectionId) return;
    if (!sec.pick.right) {
      setPickMissed(true);
      setWrong((w) => w + 1);
      say("wrong", sec.pick.why);
      cue("wrong");
      return;
    }
    setPicked(sectionId);
    say("ok", sec.pick.why);
    if (!settle(called, missed, sectionId, pickMissed, wrong)) cue("right");
  };

  const nextLine = () => {
    const order = lines.map((l) => l.id);
    const at = openId ? order.indexOf(openId) : -1;
    const after = [...order.slice(at + 1), ...order.slice(0, at + 1)];
    setOpenId(after.find((id) => !isCalled(byId.get(id)!, called)) ?? null);
  };

  const clear = () => {
    setOpenId(null);
    setCalled({});
    setMissed({});
    setWrong(0);
    setPicked(null);
    setPickMissed(false);
    setHinted(null);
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

  // "Show me": the next unfinished item's first line still to call, opened and outlined, with a pointer.
  const showMe = () => {
    for (const t of setting.tasks) {
      if (done[t.id]) continue;
      const target = t.lines.find((id) => !isCalled(byId.get(id)!, called));
      if (target) {
        const l = byId.get(target)!;
        setOpenId(target);
        setHinted(target);
        say("info", l.hint ?? COPY.prompts.call);
        return;
      }
      if (t.pickSection && picked !== t.pickSection) {
        const first = setting.sections.find((s) => s.id === t.pickSection)?.lines[0];
        if (first) {
          setOpenId(first.id);
          setHinted(first.id);
        }
        say("info", COPY.prompts.pick);
        return;
      }
    }
    const left = lines.find((l) => !isCalled(l, called));
    if (left) {
      setOpenId(left.id);
      setHinted(left.id);
      say("info", left.hint ?? COPY.prompts.call);
    }
  };

  /* What's on screen ------------------------------------------------------ */

  const open = openId ? byId.get(openId) ?? null : null;
  const openCalled = open ? isCalled(open, called) : false;
  const openSection = open ? sectionOf(setting, open.id) : undefined;
  const canSign = !!openSection?.pick && picked !== openSection.id && !!pickTask;
  const found = problems.filter((l) => isCalled(l, called)).length;
  const allDone = setting.tasks.every((t) => done[t.id]);

  let panel: React.ReactNode;
  if (open) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.whatThisIs}>
        <p>{open.about}</p>
        {openCalled && (
          <>
            <p className="font-semibold" style={{ color: palette.text }}>
              {COPY.panel.answer}: {reasonLabel(setting, open.answer)}
            </p>
            <p>{open.why}</p>
            {open.fix && (
              <p className="rounded-lg border px-3 py-2" style={{ borderColor: palette.ok, color: palette.text }}>
                <span className="font-semibold">{COPY.panel.shouldSay}: </span>
                {open.fix}
              </p>
            )}
          </>
        )}
      </PanelText>
    );
  } else if (allDone) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.yoursTitle}>
        <p>{setting.yours}</p>
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={setting.title}>
        <p>{setting.intro}</p>
        <p style={{ color: palette.text }}>{setting.how}</p>
      </PanelText>
    );
  }

  let prompt: string;
  if (proving) prompt = COPY.prompts.proof;
  else if (allDone) prompt = COPY.prompts.done;
  else if (open && !openCalled) prompt = COPY.prompts.call;
  else if (canSign && pickTask && !done[pickTask.id] && found === problems.length) prompt = COPY.prompts.pick;
  else prompt = COPY.prompts.open;

  let actions: React.ReactNode = null;
  if (open) {
    actions = (
      <>
        {/* Compact on a phone: two columns, still 44px tall, so six reasons don't bury the document. */}
        {!openCalled && (
          <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-2">
            {setting.reasons.map((r) => (
              <SceneButton
                key={r.id}
                palette={palette}
                className="min-h-11 justify-center px-2 text-center leading-tight max-sm:text-[13px] sm:px-3"
                onClick={() => onCall(r.id)}
              >
                {r.label}
              </SceneButton>
            ))}
          </div>
        )}
        {canSign && openSection && (
          <SceneButton palette={palette} tone="primary" onClick={() => onPick(openSection.id)}>
            <PenLine className="h-4 w-4" aria-hidden />
            {COPY.actions.sign(openSection.heading)}
          </SceneButton>
        )}
        {openCalled && (
          <SceneButton palette={palette} tone={canSign ? "default" : "primary"} onClick={nextLine}>
            {COPY.actions.next}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </SceneButton>
        )}
      </>
    );
  }

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {COPY.toolbar(found, problems.length, wrong)}
      </span>
      {(found > 0 || wrong > 0 || picked) && (
        <SceneButton palette={palette} className="ml-auto" onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.actions.startOver}
        </SceneButton>
      )}
    </>
  );

  const tasks: SceneTask[] = setting.tasks.map((t) => ({ id: t.id, label: t.label, done: !!done[t.id], proof: proofs[t.id] }));

  const viewProps: ReadViewProps = {
    setting,
    palette,
    openId,
    called,
    missed,
    picked,
    hinted,
    onOpen,
    onPick: pickTask ? onPick : undefined,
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
      notice={notice}
      actions={actions}
      hint={{ onShow: showMe }}
      takeaway={setting.takeaway}
      proveIt={{ onStart: proveIt }}
      height="auto"
    >
      {/* With room at the bottom for the action bar, so it never covers the last line. */}
      <ReadFlat {...viewProps} />
    </SceneFrame>
  );
}
