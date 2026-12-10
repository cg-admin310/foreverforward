"use client";

// "The Month": one made-up month on a set amount of money, stop by stop (see
// model.ts). The course picks the month with `config.setting`:
//   money-forward-month     Money Forward s1: a set paycheck, a flat tire
//   money-forward-cushion   Money Forward s3: the same month with a cushion
//   first-paycheck-month    First Paycheck (self-paced): a teen's paychecks
//   money-moves-uneven      Money Moves s1: a teen, money with no schedule
//   money-moves-system      Money Moves s6: the same, with the system on
//   money-sprouts-kid       Money Sprouts s2: $5 a week and the ice cream truck
//   money-sprouts-lemonade  Money Sprouts s4: a lemonade stand month
//   own-it-business         Own It s3: a business month
//   launch-year-summer      Launch Year s6: first summer, a school deposit due
//   fresh-start-first-month Fresh Start s6: a first month home
// Unknown or missing: money-forward-month.
//
// One pick per stop, and the month can't be undone: a wrong pick costs a fee
// (or a decline) and the checklist item it's tied to can't tick this time,
// so "Live the month again" is the way to a clean month. "Prove it" is that
// clean month, cold: all three earned in one run ticks all three. A month
// reads best flat, so this lab has no 3D view.

import { useMemo, useRef, useState } from "react";
import { ArrowRight, Lightbulb, RotateCcw } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, type SceneNotice, type SceneTask } from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { MonthFlat, type MonthViewProps } from "./view-flat";
import {
  choose,
  fill,
  isOver,
  lockedBy,
  money,
  next,
  settingFor,
  startMonth,
  stopAt,
  summarize,
  taskEarned,
  totalFees,
  type MonthSetting,
  type MonthState,
  type RunSummary,
} from "./model";
import { COPY } from "./copy";

export default function TheMonthScene(props: SceneProps) {
  const setting = settingFor(props.config);
  // Keyed, so a change of month starts clean.
  return <Month key={setting.id} setting={setting} {...props} />;
}

function Month({ setting, brand, palette, onEvent }: SceneProps & { setting: MonthSetting }) {
  const first = useMemo(() => startMonth(setting), [setting]);
  const [st, setSt] = useState<MonthState>(first);
  const [last, setLast] = useState<RunSummary | null>(null);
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

  /** Tick whatever this state has earned. In "Prove it", only a whole clean month counts. */
  const settle = (s: MonthState): boolean => {
    let ticked = false;
    if (proving) {
      if (!isOver(setting, s)) return false;
      const earned = setting.tasks.filter((t) => taskEarned(setting, s, t));
      if (earned.length < setting.tasks.length) {
        say("wrong", COPY.verdict.proofMiss(earned.length, setting.tasks.length));
        cue("wrong");
        setProving(false);
        return true;
      }
      for (const t of setting.tasks) ticked = mark(t.id, `${COPY.provedPrefix} ${lowerFirst(t.proof(s))}`) || ticked;
      setProving(false);
      return ticked;
    }
    for (const t of setting.tasks) if (taskEarned(setting, s, t)) ticked = mark(t.id, t.proof(s)) || ticked;
    return ticked;
  };

  const stop = stopAt(setting, st);
  const over = isOver(setting, st);
  const chosen = stop ? st.picks[stop.id] ?? null : null;

  const onChoose = (choiceId: string) => {
    const c = stop?.choices.find((x) => x.id === choiceId);
    if (!stop || !c) return;
    const res = choose(setting, st, choiceId);
    if (res.kind === "locked") return;
    if (res.kind === "declined") {
      setSt(res.st);
      say("wrong", setting.kid ? COPY.verdict.kidShort(money(res.had)) : COPY.verdict.declined(money(res.had)));
      cue("wrong");
      return;
    }
    setSt(res.st);
    setHinted(null);
    if (res.fees > 0) {
      const extra = c.tone === "wrong" ? ` ${c.why}` : "";
      say("wrong", `${COPY.verdict.overdraft(money(res.fees))}${extra}`);
      cue("wrong");
    } else {
      say(c.tone, fill(c.why, res.st));
      if (c.tone === "wrong") cue("wrong");
      else if (!settle(res.st) && c.tone === "ok") cue("right");
    }
  };

  const onNext = () => {
    const s = next(setting, st);
    setSt(s);
    setHinted(null);
    const fresh = s.log.slice(s.arrival.from);
    if (s.arrival.fees > 0) {
      const odIndex = fresh.findIndex((e) => e.kind === "fee" && e.text.startsWith("Overdraft"));
      if (odIndex > 0) say("wrong", COPY.verdict.arrivalOverdraft(fresh[odIndex - 1].text, money(-fresh[odIndex].amount)));
      else say("wrong", COPY.verdict.arrivalLate(money(s.arrival.fees)));
      cue("wrong");
    } else if (s.arrival.declined > 0) {
      const d = fresh.find((e) => e.kind === "declined");
      say("wrong", COPY.verdict.arrivalDeclined(d?.text ?? "A payment", setting.pots.main));
      cue("wrong");
    }
    if (isOver(setting, s)) {
      if (!settle(s)) cue("done");
    }
  };

  const restart = () => {
    if (over) setLast(summarize(st));
    setSt(startMonth(setting));
    setHinted(null);
  };

  const startOver = () => {
    restart();
    setProving(false);
  };

  const proveIt = () => {
    setSt(startMonth(setting));
    setHinted(null);
    setProving(true);
    say("info", COPY.prompts.proof);
  };

  // "Show me": the choice to weigh at this stop, outlined, with what to look at.
  const showMe = () => {
    if (over) {
      say("info", COPY.prompts.over);
      return;
    }
    if (!stop) return;
    if (chosen || stop.choices.length === 0) {
      say("info", stop.choices.length === 0 ? COPY.prompts.nothing : setting.stops[st.at + 1] ? COPY.prompts.next : COPY.prompts.last);
      return;
    }
    if (stop.best) setHinted(stop.best);
    say("info", stop.hint);
  };

  /* What's on screen ------------------------------------------------------ */

  const allDone = setting.tasks.every((t) => done[t.id]);
  const nextStop = setting.stops[st.at + 1];

  let prompt: string;
  if (proving && !over) prompt = COPY.prompts.proof;
  else if (over) prompt = allDone ? COPY.prompts.done : COPY.prompts.over;
  else if (!stop || chosen || stop.choices.length === 0) prompt = stop?.choices.length === 0 ? COPY.prompts.nothing : nextStop ? COPY.prompts.next : COPY.prompts.last;
  else prompt = COPY.prompts.pick;

  let actions: React.ReactNode;
  if (over) {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={restart}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {COPY.actions.again}
      </SceneButton>
    );
  } else if (stop && (chosen || stop.choices.length === 0)) {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={onNext}>
        {nextStop ? COPY.actions.next(nextStop.day) : COPY.actions.finish}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </SceneButton>
    );
  } else if (stop) {
    actions = (
      <>
        {stop.choices.map((c) => {
          const has = lockedBy(setting, st, c);
          const isHint = hinted === c.id;
          return (
            <SceneButton
              key={c.id}
              palette={palette}
              onClick={() => onChoose(c.id)}
              disabled={has !== null}
              lockedReason={has !== null ? COPY.locked(setting.pots.save, money(has)) : null}
              className={`text-left ${isHint ? "outline-dashed outline-2 outline-offset-2" : ""}`}
              style={isHint ? { outlineColor: palette.signal } : undefined}
              aria-describedby={isHint ? "the-month-hint" : undefined}
            >
              {isHint && <Lightbulb className="h-4 w-4 shrink-0" aria-hidden />}
              {fill(c.label, st)}
              {isHint && (
                <span id="the-month-hint" className="sr-only">
                  {COPY.actions.tryThis}
                </span>
              )}
            </SceneButton>
          );
        })}
      </>
    );
  }

  const fees = totalFees(st);
  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {over ? COPY.toolbar.over : COPY.toolbar.day(stop?.day ?? setting.days, setting.days)}
        {setting.overdraftFee !== null || setting.bills.some((b) => b.lateFee > 0) ? ` · ${COPY.toolbar.fees(money(fees))}` : ""}
        {setting.overdraftFee === null && st.declined > 0 ? ` · ${COPY.toolbar.declined(st.declined)}` : ""}
      </span>
      {(st.at > 0 || chosen) && (
        <SceneButton palette={palette} className="ml-auto" onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.actions.startOver}
        </SceneButton>
      )}
    </>
  );

  let panel: React.ReactNode;
  if (over && allDone) {
    panel = (
      <PanelText palette={palette} title={COPY.panel.yoursTitle}>
        <p>{setting.yours}</p>
      </PanelText>
    );
  } else {
    const upcoming = setting.bills;
    panel = (
      <PanelText palette={palette} title={setting.title}>
        <p>{setting.intro}</p>
        <p style={{ color: palette.text }}>{setting.how}</p>
        {upcoming.length > 0 && (
          <>
            <p className="font-semibold" style={{ color: palette.text }}>
              {COPY.panel.bills}
            </p>
            <ul className="space-y-1">
              {upcoming.map((b) => (
                <li key={b.id}>
                  {b.name}: {money(b.amount)}, {COPY.panel.due(b.due)} · {COPY.status[st.bills[b.id]]}
                </li>
              ))}
            </ul>
          </>
        )}
      </PanelText>
    );
  }

  const tasks: SceneTask[] = setting.tasks.map((t) => ({ id: t.id, label: t.label, done: !!done[t.id], proof: proofs[t.id] }));

  // Choices can wrap tall on a phone; leave room so the event stays above them.
  const room: MonthViewProps["room"] = !actions ? null : stop && !over && !chosen && stop.choices.length > 0 ? "pick" : "next";
  const viewProps: MonthViewProps = { setting, palette, st, last, room };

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
      {/* With room at the bottom for the action bar, so it never covers the event or the end of the month. */}
      <MonthFlat {...viewProps} />
    </SceneFrame>
  );
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
