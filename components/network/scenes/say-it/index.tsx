"use client";

// "Say It": a short conversation with a made-up person (see model.ts). The
// course picks the conversation with `config.setting`, for example
// "credit-comeback-collector" or "heavy-days-friend". Unknown or missing:
// "money-forward-lower-rate".
//
// Each turn the learner picks one of three replies. The one that works says
// why and moves the talk on. One that doesn't says why, shows where it led,
// and the learner tries the turn again; it counts as a miss. A checklist item
// ticks only when its turns each went right the first time, so "Start over"
// is the way to a clean run. "Prove it" is that clean run, cold: every turn
// right first time ticks all three. A conversation reads best flat, so this
// lab has no 3D view.

import { useMemo, useRef, useState } from "react";
import { Copy, Lightbulb, RotateCcw } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, type SceneNotice, type SceneTask } from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { PAPER, RADIUS, SHADOW } from "../flat-kit";
import { SayFlat, type SayViewProps } from "./view-flat";
import { replyOrder, settingFor, workingIndex, wordsThatWorked, type SaySetting } from "./model";
import { COPY } from "./copy";

export default function SayItScene(props: SceneProps) {
  const setting = settingFor(props.config);
  // Keyed, so a change of setting starts a clean conversation.
  return <Talk key={setting.id} setting={setting} {...props} />;
}

function Talk({ setting, brand, palette, onEvent }: SceneProps & { setting: SaySetting }) {
  const words = useMemo(() => wordsThatWorked(setting), [setting]);
  const total = setting.turns.length;

  const [at, setAt] = useState(0);
  const [run, setRun] = useState(0);
  const [missed, setMissed] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<number | null>(null);
  const [weak, setWeak] = useState(0);
  const [hinted, setHinted] = useState<number | null>(null);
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

  /** After a turn goes right: tick whatever is now earned. `next` is the turn now being played. */
  const settle = (next: number, m: Record<string, boolean>, w: number) => {
    let ticked = false;
    if (proving) {
      if (next < total) return false;
      if (w > 0) {
        say("wrong", COPY.verdict.proofMiss(w));
        cue("wrong");
        return true;
      }
      for (const t of setting.tasks) ticked = mark(t.id, `${COPY.provedPrefix} ${t.proof}`) || ticked;
      setProving(false);
      return ticked;
    }
    const reached = new Set(setting.turns.slice(0, next).map((t) => t.id));
    for (const t of setting.tasks) {
      if (t.turns.every((id) => reached.has(id) && !m[id])) ticked = mark(t.id, t.proof) || ticked;
    }
    return ticked;
  };

  const onPick = (index: number) => {
    const turn = setting.turns[at];
    if (!turn || pending !== null) return;
    const reply = turn.replies[index];
    if (!reply) return;
    if (!reply.works) {
      const m = { ...missed, [turn.id]: true };
      setMissed(m);
      setWeak((w) => w + 1);
      setPending(index);
      setHinted(null);
      say("wrong", reply.why);
      cue("wrong");
      return;
    }
    const next = at + 1;
    setAt(next);
    setHinted(null);
    say("ok", reply.why);
    const ticked = settle(next, missed, weak);
    if (!ticked) cue(next >= total ? "done" : "right");
  };

  const retry = () => setPending(null);

  const clear = () => {
    setAt(0);
    setMissed({});
    setPending(null);
    setWeak(0);
    setHinted(null);
    setRun((r) => r + 1);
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

  const copyWords = async () => {
    const text = words.map((w) => `"${w}"`).join("\n");
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(text);
      say("info", COPY.verdict.copied);
    } catch {
      say("info", COPY.verdict.copyFailed);
    }
  };

  // "Show me": on a turn that just went wrong, open it again and outline the
  // reply that works. Otherwise, say what to listen for on this turn.
  const showMe = () => {
    const turn = setting.turns[at];
    if (!turn) {
      say("info", COPY.prompts.finished);
      return;
    }
    if (pending !== null) {
      setPending(null);
      setHinted(workingIndex(turn));
      say("info", COPY.verdict.showMe);
      return;
    }
    say("info", turn.hint);
  };

  /* What's on screen ------------------------------------------------------ */

  const finished = at >= total;
  const turn = finished ? null : setting.turns[at];
  const allDone = setting.tasks.every((t) => done[t.id]);

  let prompt: string;
  if (proving) prompt = COPY.prompts.proof;
  else if (allDone && finished) prompt = COPY.prompts.done;
  else if (finished) prompt = allDone ? COPY.prompts.finished : COPY.prompts.again;
  else if (pending !== null) prompt = COPY.prompts.retry;
  else prompt = COPY.prompts.pick;

  let actions: React.ReactNode = null;
  if (turn && pending !== null) {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={retry}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {COPY.actions.retry}
      </SceneButton>
    );
  } else if (turn) {
    // Reply cards: compact, and the stack scrolls inside a capped height, so on
    // a phone three long replies never push the conversation out of view.
    actions = (
      <div className="w-[min(40rem,calc(100vw_-_3rem))] max-w-full" role="group" aria-label={COPY.prompts.pick}>
        <p className="hidden px-1 pb-1 text-[12px] font-semibold uppercase tracking-wide sm:block" style={{ color: palette.muted }} aria-hidden>
          {COPY.stage.replies}
        </p>
        <div className="flex max-h-[min(36vh,15rem)] flex-col gap-1.5 overflow-y-auto overscroll-contain p-1 sm:max-h-[min(50vh,22rem)] sm:gap-2">
          {replyOrder(at, run).map((i) => {
            const r = turn.replies[i];
            const outlined = hinted === i;
            return (
              <button
                key={`${turn.id}-${i}`}
                type="button"
                onClick={() => onPick(i)}
                aria-label={`${COPY.actions.sayLabel(r.text)}${outlined ? `. ${COPY.actions.thisOne}` : ""}`}
                className="block min-h-11 w-full shrink-0 px-3 [box-shadow:var(--rest)] py-2 text-left text-[14px] font-medium leading-snug transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:[box-shadow:var(--lift)] focus-visible:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:[box-shadow:var(--lift)] motion-reduce:translate-none sm:text-[15px]"
                style={
                  {
                    "--lift": SHADOW.raised,
                    background: PAPER.sheet,
                    color: PAPER.ink,
                    borderRadius: RADIUS.card,
                    "--rest": SHADOW.rest,
                    border: outlined ? `2px dashed ${palette.signal}` : "2px solid transparent",
                    outlineColor: palette.text,
                  } as React.CSSProperties
                }
              >
                {outlined && (
                  <span
                    className="mb-1 mr-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold"
                    style={{ background: palette.signal, color: palette.bg }}
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden />
                    {COPY.actions.thisOne}
                  </span>
                )}
                {r.text}
              </button>
            );
          })}
        </div>
      </div>
    );
  } else {
    actions = (
      <>
        <SceneButton palette={palette} tone="primary" onClick={copyWords}>
          <Copy className="h-4 w-4" aria-hidden />
          {COPY.actions.copy}
        </SceneButton>
        <SceneButton palette={palette} onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.actions.startOver}
        </SceneButton>
      </>
    );
  }

  const panel =
    finished ? (
      <PanelText palette={palette} title={allDone ? COPY.panel.yoursTitle : COPY.panel.wordsTitle}>
        {allDone && <p style={{ color: palette.text }}>{setting.yours}</p>}
        <ul className="space-y-1.5">
          {words.map((w, k) => (
            <li key={k} style={{ color: palette.text }}>
              &ldquo;{w}&rdquo;
            </li>
          ))}
        </ul>
        {setting.note?.kind === "help" && <p className="font-semibold" style={{ color: palette.text }}>{setting.note.text}</p>}
      </PanelText>
    ) : (
      <PanelText palette={palette} title={COPY.panel.theScene}>
        <p style={{ color: palette.text }}>{setting.intro}</p>
        {setting.note?.kind === "help" && <p className="font-semibold" style={{ color: palette.text }}>{setting.note.text}</p>}
        {setting.rules && setting.rules.length > 0 && (
          <>
            <p className="pt-1 font-semibold" style={{ color: palette.text }}>
              {COPY.panel.rules}
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              {setting.rules.map((r, k) => (
                <li key={k}>{r}</li>
              ))}
            </ul>
          </>
        )}
      </PanelText>
    );

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {COPY.toolbar(at + 1, total, weak)}
      </span>
      {(at > 0 || weak > 0) && (
        <SceneButton palette={palette} className="ml-auto" onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.actions.startOver}
        </SceneButton>
      )}
    </>
  );

  const tasks: SceneTask[] = setting.tasks.map((t) => ({ id: t.id, label: t.label, done: !!done[t.id], proof: proofs[t.id] }));

  const viewProps: SayViewProps = { setting, palette, at, missed, pending, words, run };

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
      <SayFlat {...viewProps} />
      {/* Room for the action bar, so it never covers the last bubble. */}
      <div className="h-6" aria-hidden style={{ background: palette.bg }} />
    </SceneFrame>
  );
}
