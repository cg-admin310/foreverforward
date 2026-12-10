"use client";

// "Real or Not": a stack of made-up cards (texts, calls written out, ads,
// letters, posts, offers) to sort (see model.ts). The course picks the stack
// with `config.setting`; unknown or missing: "get-hired-job-scams", Get
// Hired's shared job-scam setting. `config.jobCards: true` adds two of its
// job cards to another setting (Money Moves).
//
// A card can't be sorted until its sender or link has been checked. "Real"
// is judged at once; "Not real" needs the tell, from the setting's short
// list. A wrong call says why and counts as a miss; the card stays until it's
// sorted right. Once every card is sorted, one more decision: what to do
// instead, or where to report it. The last checklist item needs a clean pass
// (every card and that answer right the first time); "Start over" deals the
// cards in a new order. "Prove it" is that clean pass, cold, with no pressure
// check. Cards read best flat, so this lab has no 3D view: each card is the
// real thing on a desk (a phone, a letter, a browser window; see view-flat).

import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, RotateCcw, X } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, type SceneNotice, type SceneTask } from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { RealFlat, type RealViewProps } from "./view-flat";
import { dealCards, settingFor, tellLabel, type Card, type RealSetting, type ReportOption } from "./model";
import { COPY } from "./copy";

export default function RealOrNotScene(props: SceneProps) {
  const { setting: id, jobCards } = props.config;
  const setting = useMemo(() => settingFor({ setting: id, jobCards }), [id, jobCards]);
  // Keyed, so a change of setting starts a clean stack.
  return <Stack key={setting.id} setting={setting} {...props} />;
}

function Stack({ setting, brand, palette, onEvent }: SceneProps & { setting: RealSetting }) {
  const [deal, setDeal] = useState(0);
  const cards = useMemo(() => dealCards(setting.cards, deal), [setting, deal]);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const kid = setting.audience === "kid";

  const [openId, setOpenId] = useState<string | null>(null);
  const [sorted, setSorted] = useState<Record<string, string>>({});
  const [missed, setMissed] = useState<Record<string, boolean>>({});
  const [wrong, setWrong] = useState(0);
  const [whoShown, setWhoShown] = useState<Record<string, boolean>>({});
  const [linkShown, setLinkShown] = useState<Record<string, boolean>>({});
  const [pressureShown, setPressureShown] = useState<Record<string, boolean>>({});
  // "Not real" was pressed on the open card: the bar now asks for the tell.
  const [pendingNot, setPendingNot] = useState(false);
  const [reportPicked, setReportPicked] = useState<string | null>(null);
  const [reportMissed, setReportMissed] = useState(false);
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

  const checked = (id: string) => !!whoShown[id] || !!linkShown[id];
  const allSortedIn = (s: Record<string, string>) => cards.every((c) => !!s[c.id]);
  const missCount = (m: Record<string, boolean>) => cards.filter((c) => m[c.id]).length;

  /** The proof for a fake caught after a check, with what the check showed and the tell named. */
  const checkedProof = (c: Card, tell: string) =>
    whoShown[c.id]
      ? COPY.proofs.who(c.from, c.who.shows, tellLabel(setting, tell))
      : COPY.proofs.link(c.from, c.link?.goesTo ?? "", tellLabel(setting, tell));

  const cleanProof = () => {
    const fakes = cards.filter((c) => !c.real).length;
    return `${COPY.proofs.clean(cards.length, fakes, cards.length - fakes)} ${setting.report.proof}`;
  };

  /** After a right sort or a right answer: tick whatever is now earned. */
  const settle = (s: Record<string, string>, m: Record<string, boolean>, reported: boolean, rm: boolean, card?: Card) => {
    let ticked = false;
    if (proving) {
      if (!allSortedIn(s) || !reported) return false;
      const n = missCount(m);
      if (n > 0 || rm) {
        say("wrong", n > 0 ? COPY.verdict.proofMiss(n) : COPY.verdict.reportMiss);
        cue("wrong");
        return true;
      }
      // Every card and the last answer right the first time, cold: all three tick.
      const P = COPY.proofs;
      const fake = cards.find((c) => !c.real && checked(c.id));
      if (fake) ticked = mark("checked-fake", P.proved(checkedProof(fake, s[fake.id]))) || ticked;
      ticked = mark("real-and-fake", P.proved(setting.tasks.pair.proof)) || ticked;
      ticked = mark("clean-pass", P.proved(cleanProof())) || ticked;
      setProving(false);
      return ticked;
    }
    // A fake caught the first time, after checking who's behind it or where it sends you, with a right tell.
    if (card && !card.real && !m[card.id] && checked(card.id)) {
      ticked = mark("checked-fake", checkedProof(card, s[card.id])) || ticked;
    }
    // The real card that rushes you and the calm, polished fake: both right the first time.
    if (setting.tasks.pair.cards.every((id) => !!s[id] && !m[id])) {
      ticked = mark("real-and-fake", setting.tasks.pair.proof) || ticked;
    }
    if (allSortedIn(s) && missCount(m) === 0 && reported && !rm) {
      ticked = mark("clean-pass", cleanProof()) || ticked;
    }
    return ticked;
  };

  const onOpen = (id: string | null) => {
    setOpenId(id);
    setPendingNot(false);
    if (hinted && (!id || (hinted !== id && !hinted.startsWith(`${id}:`)))) setHinted(null);
  };

  const onWho = (id: string) => {
    setWhoShown((x) => ({ ...x, [id]: true }));
    if (hinted === `${id}:who`) setHinted(null);
  };

  const onLink = (id: string) => {
    if (!byId.get(id)?.link) return;
    setLinkShown((x) => ({ ...x, [id]: true }));
    if (hinted === `${id}:link`) setHinted(null);
  };

  // Not offered in "Prove it": there the card is read cold.
  const onPressure = (id: string) => {
    if (proving) return;
    setPressureShown((x) => ({ ...x, [id]: true }));
  };

  const open = openId ? byId.get(openId) ?? null : null;

  const miss = (c: Card) => {
    setMissed((m) => ({ ...m, [c.id]: true }));
    setWrong((w) => w + 1);
    cue("wrong");
  };

  const accept = (c: Card, verdict: string) => {
    const s = { ...sorted, [c.id]: verdict };
    setSorted(s);
    setPendingNot(false);
    setHinted(null);
    const first = !missed[c.id];
    const said = verdict === "real" ? COPY.verdict.real : COPY.verdict.notReal(tellLabel(setting, verdict));
    say("ok", first ? `${said} ${c.why}` : COPY.verdict.later);
    if (!settle(s, missed, !!reportPicked, reportMissed, c)) cue("right");
  };

  const sortReal = () => {
    if (!open || sorted[open.id] || !checked(open.id)) return;
    if (!open.real) {
      miss(open);
      say("wrong", COPY.verdict.wrongFake(open.why));
      return;
    }
    accept(open, "real");
  };

  const sortTell = (tell: string) => {
    if (!open || sorted[open.id] || !checked(open.id)) return;
    if (open.real) {
      miss(open);
      setPendingNot(false);
      say("wrong", COPY.verdict.wrongReal(open.why));
      return;
    }
    if (!open.tells.includes(tell)) {
      miss(open);
      say("wrong", COPY.verdict.wrongTell(tellLabel(setting, tell), open.why));
      return;
    }
    accept(open, tell);
  };

  const onReport = (opt: ReportOption) => {
    if (reportPicked || !allSortedIn(sorted)) return;
    if (!opt.right) {
      setReportMissed(true);
      setWrong((w) => w + 1);
      say("wrong", opt.why);
      cue("wrong");
      return;
    }
    setReportPicked(opt.id);
    say("ok", opt.why);
    if (!settle(sorted, missed, true, reportMissed)) cue("right");
  };

  const nextCard = () => {
    const order = cards.map((c) => c.id);
    const at = openId ? order.indexOf(openId) : -1;
    const after = [...order.slice(at + 1), ...order.slice(0, at + 1)];
    onOpen(after.find((id) => !sorted[id]) ?? null);
  };

  const clear = () => {
    setOpenId(null);
    setSorted({});
    setMissed({});
    setWrong(0);
    setWhoShown({});
    setLinkShown({});
    setPressureShown({});
    setPendingNot(false);
    setReportPicked(null);
    setReportMissed(false);
    setHinted(null);
  };

  /** Start over: a new deal, so a clean pass is a real read of every card. */
  const startOver = () => {
    clear();
    setDeal((d) => d + 1);
    setProving(false);
  };

  const proveIt = () => {
    clear();
    setDeal((d) => d + 1);
    setProving(true);
    say("info", COPY.prompts.proof);
  };

  const allSorted = allSortedIn(sorted);
  const allDone = ["checked-fake", "real-and-fake", "clean-pass"].every((id) => done[id]);

  // "Show me": the next step on the card in hand, never the answer.
  const showMe = () => {
    if (allSorted) {
      say("info", reportPicked ? COPY.prompts.again : COPY.hints.report);
      return;
    }
    const target = open && !sorted[open.id] ? open : cards.find((c) => !sorted[c.id]);
    if (!target) return;
    if (target !== open) {
      setOpenId(target.id);
      setPendingNot(false);
    }
    if (!whoShown[target.id]) {
      setHinted(`${target.id}:who`);
      say("info", target === open ? COPY.hints.who : `${COPY.hints.open} ${COPY.hints.who}`);
    } else if (target.link && !linkShown[target.id]) {
      setHinted(`${target.id}:link`);
      say("info", COPY.hints.link);
    } else {
      setHinted(target.id);
      say("info", target.hint);
    }
  };

  /* What's on screen ------------------------------------------------------ */

  const tellsList = (
    <>
      <p className="font-semibold" style={{ color: palette.text }}>
        {COPY.panel.tellsTitle}
      </p>
      <ul className="list-disc space-y-1 pl-5">
        {setting.tells.map((t) => (
          <li key={t.id}>{t.label}</li>
        ))}
      </ul>
    </>
  );

  const explain = (c: Card) => (
    <PanelText palette={palette} title={c.real ? COPY.panel.whyReal : COPY.panel.whyNot}>
      <p style={{ color: palette.text }}>{c.why}</p>
      {!c.real && (
        <p>
          <span className="font-semibold" style={{ color: palette.text }}>
            {COPY.panel.theTell}:{" "}
          </span>
          {c.tells.map((t) => tellLabel(setting, t)).join("; ")}
        </p>
      )}
      <p>
        <span className="font-semibold" style={{ color: palette.text }}>
          {COPY.panel.sender}:{" "}
        </span>
        <span className="block break-words" style={{ color: palette.text }}>
          {c.who.shows}
        </span>
        {c.who.note}
      </p>
      {c.link && (
        <p>
          <span className="font-semibold" style={{ color: palette.text }}>
            {COPY.panel.link}:{" "}
          </span>
          <span className="block break-all" style={{ color: palette.text }}>
            {c.link.goesTo}
          </span>
          {c.link.note}
        </p>
      )}
      {c.pressureNote && (
        <p>
          <span className="font-semibold" style={{ color: palette.text }}>
            {COPY.panel.pressure}:{" "}
          </span>
          {c.pressureNote}
        </p>
      )}
      <p className="rounded-lg border px-3 py-2" style={{ borderColor: palette.ok, color: palette.text }}>
        <span className="font-semibold">{COPY.panel.safeMove}: </span>
        {c.safeMove}
      </p>
    </PanelText>
  );

  const turnTo = (
    <PanelText palette={palette} title={setting.turnTo.title}>
      <ul className="list-disc space-y-1 pl-5">
        {setting.turnTo.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {!allDone && <p style={{ color: palette.text }}>{COPY.prompts.again}</p>}
    </PanelText>
  );

  let panel: React.ReactNode;
  if (open && sorted[open.id]) panel = explain(open);
  else if (allSorted && !reportPicked)
    panel = (
      <PanelText palette={palette} title={setting.report.question}>
        <p>{COPY.panel.reportHint}</p>
      </PanelText>
    );
  else if (allSorted || allDone) panel = turnTo;
  else
    panel = (
      <PanelText palette={palette} title={setting.title}>
        {!open && <p>{setting.intro}</p>}
        <p style={{ color: palette.text }}>{setting.how}</p>
        {tellsList}
      </PanelText>
    );

  let prompt: string;
  if (allDone && !proving && (allSorted || sortedCount(sorted) === 0)) prompt = COPY.prompts.done;
  else if (allSorted && !reportPicked) prompt = setting.report.question;
  else if (allSorted) prompt = COPY.prompts.again;
  else if (open && !sorted[open.id])
    prompt = !checked(open.id) ? COPY.prompts.check : pendingNot ? COPY.prompts.tell : COPY.prompts.sort;
  else if (proving && !open) prompt = COPY.prompts.proof;
  else prompt = COPY.prompts.next;

  const lockedReason = kid ? COPY.actions.checkFirstKid : COPY.actions.checkFirst;
  let actions: React.ReactNode = null;
  if (allSorted && !reportPicked) {
    actions = setting.report.options.map((o) => (
      <SceneButton key={o.id} palette={palette} onClick={() => onReport(o)}>
        {o.label}
      </SceneButton>
    ));
  } else if (open && !sorted[open.id]) {
    const ready = checked(open.id);
    actions = pendingNot ? (
      <>
        {setting.tells.map((t) => (
          <SceneButton key={t.id} palette={palette} onClick={() => sortTell(t.id)}>
            {t.label}
          </SceneButton>
        ))}
        <SceneButton palette={palette} onClick={() => setPendingNot(false)}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {COPY.actions.back}
        </SceneButton>
      </>
    ) : (
      <>
        <SceneButton palette={palette} disabled={!ready} lockedReason={ready ? null : lockedReason} onClick={sortReal}>
          <Check className="h-4 w-4" aria-hidden />
          {COPY.actions.real}
        </SceneButton>
        <SceneButton palette={palette} disabled={!ready} lockedReason={ready ? null : lockedReason} onClick={() => setPendingNot(true)}>
          <X className="h-4 w-4" aria-hidden />
          {COPY.actions.notReal}
        </SceneButton>
      </>
    );
  } else if (open && !allSorted) {
    actions = (
      <SceneButton palette={palette} tone="primary" onClick={nextCard}>
        {COPY.actions.next}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </SceneButton>
    );
  }

  const count = sortedCount(sorted);
  const toolbar = (
    <>
      <span className="text-sm" style={{ color: palette.muted }}>
        {COPY.toolbar(count, cards.length, wrong)}
      </span>
      {(count > 0 || wrong > 0) && (
        <SceneButton palette={palette} className="ml-auto" onClick={startOver}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {COPY.actions.startOver}
        </SceneButton>
      )}
    </>
  );

  const tasks: SceneTask[] = [
    { id: "checked-fake", label: setting.tasks.checked, done: !!done["checked-fake"], proof: proofs["checked-fake"] },
    { id: "real-and-fake", label: setting.tasks.pair.label, done: !!done["real-and-fake"], proof: proofs["real-and-fake"] },
    { id: "clean-pass", label: setting.tasks.clean, done: !!done["clean-pass"], proof: proofs["clean-pass"] },
  ];

  const viewProps: RealViewProps = {
    setting,
    cards,
    palette,
    openId,
    sorted,
    missed,
    whoShown,
    linkShown,
    pressureShown,
    pressureOffered: !proving,
    hinted,
    pendingNot,
    room: !!actions,
    onOpen,
    onWho,
    onLink,
    onPressure,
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
      {/* With room for the action bar; the open card scrolls clear of it. */}
      <RealFlat {...viewProps} />
    </SceneFrame>
  );
}

function sortedCount(sorted: Record<string, string>): number {
  return Object.keys(sorted).length;
}
