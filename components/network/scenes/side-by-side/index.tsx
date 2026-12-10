"use client";

// "Side by Side": two to five made-up offers for the same thing (see
// model.ts). The course picks the offers with `config.setting`; unknown or
// missing falls back to "money-forward-300".
//
// For each offer the learner finds the catch in the small print (or says
// there isn't one), then works out the real number by choosing the right
// math out of three, lettered A to C (the working is written on the paper).
// Once every number is worked out, the learner picks the best offer for the
// stated person, then says why. Every wrong try says why
// and counts as a miss; a checklist item ticks only when its steps were each
// right the first time, so "Start over" is the way to a clean run. "Prove
// it" is that clean run, cold. Offers read best flat, so there's no 3D view.

import { useMemo, useRef, useState } from "react";
import { ArrowRight, Ban, CircleAlert, RotateCcw } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, type SceneNotice, type SceneTask } from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { SbsFlat, type SbsViewProps } from "./view-flat";
import {
  allSteps,
  catchLines,
  catchStep,
  offerOf,
  pickStep,
  settingFor,
  workLetter,
  workOptions,
  workStep,
  type SbsSetting,
} from "./model";
import { COPY } from "./copy";

export default function SideBySideScene(props: SceneProps) {
  const setting = settingFor(props.config);
  // Keyed, so a change of setting starts a clean run.
  return <Compare key={setting.id} setting={setting} {...props} />;
}

type Flags = Record<string, boolean>;

function Compare({ setting, brand, palette, onEvent }: SceneProps & { setting: SbsSetting }) {
  const steps = useMemo(() => allSteps(setting), [setting]);

  const [focus, setFocus] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [found, setFound] = useState<Flags>({});
  const [stepDone, setStepDone] = useState<Flags>({});
  const [missed, setMissed] = useState<Flags>({});
  const [wrong, setWrong] = useState(0);
  /** The right offer chosen for the current pick, waiting for its reason. */
  const [chosen, setChosen] = useState<string | null>(null);
  const [hinted, setHinted] = useState<string | null>(null);
  const [done, setDone] = useState<Flags>({});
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

  /** After a step is done: tick whatever is now earned. */
  const settle = (sd: Flags, m: Flags, w: number) => {
    let ticked = false;
    if (proving) {
      if (!steps.every((s) => sd[s])) return false;
      if (w > 0) {
        say("wrong", COPY.verdict.proofMiss(w));
        cue("wrong");
        return true;
      }
      for (const t of setting.tasks) ticked = mark(t.id, `${COPY.provedPrefix} ${t.proof}`) || ticked;
      setProving(false);
      return ticked;
    }
    for (const t of setting.tasks) if (t.steps.every((s) => sd[s] && !m[s])) ticked = mark(t.id, t.proof) || ticked;
    return ticked;
  };

  const miss = (step: string, why: string) => {
    setMissed((m) => ({ ...m, [step]: true }));
    setWrong((w) => w + 1);
    say("wrong", why);
    cue("wrong");
  };

  /** Mark a step done, say why, and tick what's earned. */
  const finish = (step: string, why: string) => {
    const sd = { ...stepDone, [step]: true };
    setStepDone(sd);
    setHinted(null);
    say("ok", missed[step] ? `${COPY.verdict.rightAgain} ${why}` : why);
    if (!settle(sd, missed, wrong)) cue("right");
    return sd;
  };

  /* Where we are --------------------------------------------------------- */

  const allWorked = setting.offers.every((o) => stepDone[workStep(o.id)]);
  const pick = allWorked ? setting.picks.find((p) => !stepDone[pickStep(p.id)]) ?? null : null;
  const offer = pick ? undefined : offerOf(setting, focus);
  const offerCatchDone = offer ? !!stepDone[catchStep(offer.id)] : false;
  const offerWorkDone = offer ? !!stepDone[workStep(offer.id)] : false;
  const allDone = setting.tasks.every((t) => done[t.id]);
  const ranOut = steps.every((s) => stepDone[s]);
  const workedCount = setting.offers.filter((o) => stepDone[workStep(o.id)]).length;
  const touched = workedCount > 0 || wrong > 0 || Object.keys(found).length > 0 || Object.keys(stepDone).length > 0;

  /* Moves ---------------------------------------------------------------- */

  const onFocus = (id: string) => {
    setFocus(id);
    setSel(null);
    if (hinted && hinted !== id) setHinted(null);
  };

  const onLine = (offerId: string, lineId: string) => {
    if (focus !== offerId) onFocus(offerId);
    if (stepDone[catchStep(offerId)]) return;
    const key = `${offerId}:${lineId}`;
    setSel(found[key] ? null : key);
  };

  const callLine = () => {
    if (!offer || !sel || offerCatchDone) return;
    const line = offer.lines.find((l) => `${offer.id}:${l.id}` === sel);
    if (!line) return;
    setSel(null);
    const step = catchStep(offer.id);
    if (!line.catch) {
      miss(step, line.why);
      return;
    }
    const f = { ...found, [sel]: true };
    setFound(f);
    const left = catchLines(offer).filter((l) => !f[`${offer.id}:${l.id}`]);
    if (left.length) {
      say("ok", `${line.why} ${COPY.prompts.oneMore}`);
      cue("right");
      return;
    }
    finish(step, line.why);
  };

  const callClean = () => {
    if (!offer || offerCatchDone) return;
    setSel(null);
    const step = catchStep(offer.id);
    if (catchLines(offer).length) {
      miss(step, `${COPY.verdict.hasCatch} ${offer.hint}`);
      return;
    }
    finish(step, offer.clean ?? "");
  };

  const onWork = (id: string) => {
    if (!offer || !offerCatchDone || offerWorkDone) return;
    const step = workStep(offer.id);
    const opt = workOptions(offer).find((o) => o.id === id);
    if (!opt) return;
    if (id !== "right") {
      miss(step, opt.why ?? "");
      return;
    }
    finish(step, `${offer.right.how}.`);
  };

  const nextOffer = () => {
    const order = setting.offers.map((o) => o.id);
    const at = focus ? order.indexOf(focus) : -1;
    const after = [...order.slice(at + 1), ...order.slice(0, at + 1)];
    const next = after.find((id) => !stepDone[catchStep(id)] || !stepDone[workStep(id)]);
    setFocus(next ?? null);
    setSel(null);
  };

  const onPickOffer = (id: string) => {
    if (!pick || chosen) return;
    if (id !== pick.right) {
      miss(pickStep(pick.id), pick.wrong[id] ?? "");
      return;
    }
    setChosen(id);
    say("info", COPY.prompts.why);
  };

  const onReason = (id: string) => {
    if (!pick || !chosen) return;
    const r = pick.reasons.find((x) => x.id === id);
    if (!r) return;
    if (!r.right) {
      miss(pickStep(pick.id), r.why);
      return;
    }
    setChosen(null);
    finish(pickStep(pick.id), pick.rightWhy);
  };

  const clear = () => {
    setFocus(null);
    setSel(null);
    setFound({});
    setStepDone({});
    setMissed({});
    setWrong(0);
    setChosen(null);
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

  // "Show me": the next step still to do, its offer opened and outlined, with where to look.
  const showMe = () => {
    const next = steps.find((s) => !stepDone[s]);
    if (!next) return;
    const [kind, id] = next.split(":");
    if (kind === "pick") {
      const p = setting.picks.find((x) => x.id === id);
      setHinted(null);
      say("info", chosen ? COPY.prompts.why : p?.hint ?? COPY.prompts.open);
      return;
    }
    const o = offerOf(setting, id);
    if (!o) return;
    setFocus(o.id);
    setSel(null);
    setHinted(o.id);
    say("info", kind === "catch" ? o.hint : setting.workHint);
  };

  /* What's on screen ------------------------------------------------------ */

  let prompt: string;
  if (proving) prompt = COPY.prompts.proof;
  else if (allDone) prompt = COPY.prompts.done;
  else if (ranOut) prompt = COPY.prompts.again;
  else if (pick) prompt = chosen ? COPY.prompts.why : pick.ask;
  else if (offer && !offerCatchDone) prompt = sel ? COPY.prompts.commit : COPY.prompts.catch;
  else if (offer && !offerWorkDone) prompt = COPY.prompts.work;
  else if (offer) prompt = COPY.prompts.next;
  else prompt = COPY.prompts.open;

  let actions: React.ReactNode = null;
  if (pick) {
    actions = chosen
      ? pick.reasons.map((r) => (
          <SceneButton key={r.id} palette={palette} onClick={() => onReason(r.id)}>
            {r.label}
          </SceneButton>
        ))
      : setting.offers.map((o) => (
          <SceneButton key={o.id} palette={palette} onClick={() => onPickOffer(o.id)}>
            {o.name}
          </SceneButton>
        ));
  } else if (offer && !offerCatchDone) {
    actions = (
      <>
        <SceneButton
          palette={palette}
          tone="primary"
          disabled={!sel}
          lockedReason={sel ? null : COPY.prompts.open}
          onClick={callLine}
        >
          <CircleAlert className="h-4 w-4" aria-hidden />
          {COPY.actions.isCatch}
        </SceneButton>
        <SceneButton palette={palette} onClick={callClean}>
          <Ban className="h-4 w-4" aria-hidden />
          {COPY.actions.noCatch}
        </SceneButton>
      </>
    );
  } else if (offer && !offerWorkDone) {
    // Short labels: the letter and where that math lands. The full working is on the paper and in the panel.
    actions = workOptions(offer).map((w, i) => (
      <SceneButton
        key={w.id}
        palette={palette}
        onClick={() => onWork(w.id)}
        aria-label={COPY.actions.workLabel(workLetter(i), w.how)}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {COPY.actions.work(workLetter(i), setting.measure.format(w.value))}
      </SceneButton>
    ));
  } else if (offer && !allWorked) {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={nextOffer}>
        {COPY.actions.next}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </SceneButton>
    );
  }

  let panel: React.ReactNode;
  if (allDone) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.yoursTitle}>
        <ul className="list-disc space-y-1 pl-5">
          {setting.yours.map((y) => (
            <li key={y}>{y}</li>
          ))}
        </ul>
      </PanelText>
    );
  } else if (pick) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.callTitle}>
        {pick.about ? (
          <p>{pick.about}</p>
        ) : (
          <p>
            <span className="font-semibold" style={{ color: palette.text }}>
              {setting.who.name}.{" "}
            </span>
            {setting.who.text}
          </p>
        )}
        <p style={{ color: palette.text }}>{pick.ask}</p>
      </PanelText>
    );
  } else if (offer) {
    const foundLines = offer.lines.filter((l) => found[`${offer.id}:${l.id}`]);
    panel = (
      <PanelText palette={palette} title={offer.name}>
        <p>
          {COPY.panel.leads}: <span style={{ color: palette.text }}>{offer.lead}</span>
        </p>
        {foundLines.length > 0 && (
          <>
            <p className="font-semibold" style={{ color: palette.text }}>
              {COPY.panel.found}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {foundLines.map((l) => (
                <li key={l.id}>{l.why}</li>
              ))}
            </ul>
          </>
        )}
        {offerCatchDone && !catchLines(offer).length && offer.clean && <p>{offer.clean}</p>}
        {offerCatchDone && !offerWorkDone && (
          <>
            <p className="font-semibold" style={{ color: palette.text }}>
              {COPY.panel.workTitle}
            </p>
            <ol className="space-y-1" style={{ fontVariantNumeric: "tabular-nums" }}>
              {workOptions(offer).map((w, i) => (
                <li key={w.id}>
                  <span className="font-bold" style={{ color: palette.text }}>
                    {workLetter(i)}.{" "}
                  </span>
                  {w.how}
                </li>
              ))}
            </ol>
          </>
        )}
        {offerWorkDone && (
          <p className="rounded-lg border px-3 py-2" style={{ borderColor: palette.ok, color: palette.text }}>
            <span className="font-semibold">{COPY.panel.real}: </span>
            {offer.right.how}
          </p>
        )}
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

  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {COPY.toolbar(workedCount, setting.offers.length, wrong)}
      </span>
      {touched && (
        <SceneButton palette={palette} className="ml-auto" onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.actions.startOver}
        </SceneButton>
      )}
    </>
  );

  const tasks: SceneTask[] = setting.tasks.map((t) => ({ id: t.id, label: t.label, done: !!done[t.id], proof: proofs[t.id] }));

  const viewProps: SbsViewProps = {
    setting,
    palette,
    focus: pick ? null : focus,
    sel,
    found,
    done: stepDone,
    missed,
    hinted,
    pickId: pick?.id ?? null,
    onFocus,
    onLine,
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
      {/* With room at the bottom for the action bar, so it never covers the last paper. */}
      <SbsFlat {...viewProps} />
    </SceneFrame>
  );
}
