"use client";

// Internet from orbit: three customers who each need something different
// from the sky. A farm family who video-call (delay matters, so low orbit,
// with enough satellites that one is always overhead), a ship mid-ocean (no
// ground station in reach, so the satellites pass the signal along by laser),
// and a TV channel (one satellite parked over a continent). The learner picks
// an orbit for each, says why it fits, tests it, and sees the honest result.
//
// The test's clock lives in the views (useFrame in 3D, a local frame loop in
// the diagram): this component only hears when a test starts and ends, so the
// panel isn't redrawn every frame.

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Minus, Plus, Satellite } from "lucide-react";
import {
  PanelText,
  PredictCard,
  SceneButton,
  SceneFrame,
  SceneLoading,
  frameClock,
  predictionProof,
  useSceneView,
  type SceneNotice,
  type SceneTask,
} from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { OrbitFlat } from "./view-flat";
import {
  CALL_LIMIT_MS,
  CUSTOMERS,
  LEO_PERIOD_MIN,
  ORBITS,
  PASS_MIN,
  RING_MAX,
  RING_MIN,
  RING_NEEDED,
  ROUTES,
  SHIP_SHORE_KM,
  SIM_MIN,
  START_PLAN,
  outcomeOf,
  ready,
  runProgress,
  testDuration,
  upSpans,
  type Customer,
  type OrbitRun,
  type Outcome,
  type Plan,
  type Relay,
  type Route,
  type Target,
} from "./model";
import { orbitCopy as copy, SHARE, type Reason } from "./copy";

const Orbit3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

const km = (n: number) => n.toLocaleString("en-US");
const roundKm = (n: number, to: number) => km(Math.round(n / to) * to);
const LOW_KM = km(ORBITS.low.altitudeKm);
const HIGH_KM = km(ORBITS.high.altitudeKm);
const SHORE_KM = roundKm(SHIP_SHORE_KM, 10);
const PASS = copy.span(PASS_MIN);
const LAP = copy.span(LEO_PERIOD_MIN);
const PREDICT_OPTIONS = copy.predict.options(LOW_KM, HIGH_KM);
const RING_OPTIONS = [4, 8, RING_NEEDED, 24].map((n) => ({ id: String(n), label: copy.ring.option(n) }));
const REASONS: Reason[] = ["delay", "reach", "cost"];

/** The orbit and the reason that serve each customer. */
const RIGHT: Record<Customer, { orbit: Route; reason: Reason }> = {
  farm: { orbit: "low", reason: "delay" },
  ship: { orbit: "low", reason: "delay" },
  tv: { orbit: "high", reason: "reach" },
};

/** What both views need to draw the scene. */
export interface OrbitViewProps {
  customer: Customer;
  /** The plan for the customer being served now. */
  plan: Plan;
  /** The test playing now, or the last one for this customer. */
  shown: Outcome | null;
  /** 0 while the shown test plays, 1 once it has played out. */
  t: number;
  /** The playing test's clock; the views turn it into progress every frame. */
  run: OrbitRun | null;
  /** A test is playing. */
  busy: boolean;
  /** Customers already served well. */
  served: Record<Customer, boolean>;
  /** Orbits whose numbers the learner has seen. */
  seen: Record<Route, boolean>;
  stationOpen: boolean;
  /** What the pointer, keyboard focus or "Show me" is on, shared by both views. */
  hovered: Target | null;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  onCustomer: (c: Customer) => void;
  /** Use this orbit for the customer being served now (tapping a satellite). */
  onOrbit: (r: Route) => void;
  onStation: () => void;
  onHover: (target: Target | null) => void;
  /** A tap on nothing: close the ground station's card. */
  onMiss: () => void;
}

const NO_RESULTS: Record<Customer, Outcome | null> = { farm: null, ship: null, tv: null };
const NO_REASONS: Record<Customer, Reason | null> = { farm: null, ship: null, tv: null };
const NO_COUNT: Record<Customer, number> = { farm: 0, ship: 0, tv: 0 };

type ProvePick = { orbit: Route | null; reason: Reason | null };
type ProveState = {
  picks: Record<Customer, ProvePick>;
  /** Checks made so far. */
  checks: number;
  /** After a check: what each row got, with why when it's wrong. */
  verdict: Record<Customer, string | null> | null;
};

/** How a finished test was judged: the result card's heading. */
type Judged = "served" | "reason" | "extra" | "no";

export default function OrbitScene({ brand, palette, onEvent }: SceneProps) {
  const { view, setView, support } = useSceneView();
  const [customer, setCustomer] = useState<Customer>("farm");
  const [plans, setPlans] = useState<Record<Customer, Plan>>({ farm: START_PLAN, ship: START_PLAN, tv: START_PLAN });
  const [reasons, setReasons] = useState<Record<Customer, Reason | null>>(NO_REASONS);
  // The last test for each customer, kept so switching back shows it, and how it was judged.
  const [results, setResults] = useState<Record<Customer, Outcome | null>>(NO_RESULTS);
  const [judged, setJudged] = useState<Record<Customer, Judged | null>>({ farm: null, ship: null, tv: null });
  const [tests, setTests] = useState<Record<Customer, number>>(NO_COUNT);
  // The test playing now. Its progress is read by the views every frame.
  const [live, setLive] = useState<Outcome | null>(null);
  const [run, setRun] = useState<OrbitRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState<Record<Route, boolean>>({ low: false, high: false });
  const [stationOpen, setStationOpen] = useState(false);
  // Each ticked task, with the proof line it earned.
  const [done, setDone] = useState<Record<string, string>>({});
  // The orbit prediction, answered by the first call that goes through either orbit.
  // `revealedBy` is that customer, so their task carries the prediction's line.
  const [guess, setGuess] = useState<string | null>(null);
  const [revealedBy, setRevealedBy] = useState<Customer | null>(null);
  // The ring-size prediction, answered by the farm's first ring test.
  const [ringGuess, setRingGuess] = useState<string | null>(null);
  const [ringRevealed, setRingRevealed] = useState(false);
  const [hovered, setHovered] = useState<Target | null>(null);
  const [notice, setNotice] = useState<SceneNotice | null>(null);
  const [prove, setProve] = useState<ProveState | null>(null);
  const timer = useRef<number | null>(null);
  const said = useRef(0);

  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  const say = (tone: SceneNotice["tone"], text: string) => {
    said.current += 1;
    setNotice({ id: said.current, tone, text });
  };

  const plan = plans[customer];
  const reason = reasons[customer];
  const shown = live && live.customer === customer ? live : results[customer];
  const shownT = busy && live?.customer === customer ? 0 : 1;

  const mark = (id: Customer, proof: string) => {
    setDone((d) => (d[id] ? d : { ...d, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  const proofFor = (o: Outcome, n: number): string => {
    const tries = copy.proofs.tries(n);
    if (o.customer === "farm") return copy.proofs.farm(o.plan.count, tries);
    if (o.customer === "ship") return copy.proofs.ship(SHORE_KM, tries);
    return copy.proofs.tv(tries);
  };

  /** Right orbit, wrong reason: why the reason doesn't hold. */
  const wrongReason = (c: Customer, r: Reason): string => {
    const W = copy.notices.why;
    if (RIGHT[c].orbit === "low") return r === "cost" ? W.lowCost : W.lowReach;
    return r === "cost" ? W.highCost : W.highDelay;
  };

  /** Why a test that didn't serve its customer failed, in one sentence. */
  const failure = (o: Outcome): string => {
    const N = copy.notices;
    switch (o.verdict) {
      case "call-lag":
        return N.lag;
      case "call-gaps":
        return N.gaps(o.ring!.count, copy.span(o.ring!.gapMin));
      case "ship-stranded":
        return N.stranded;
      case "tv-low":
        return N.tvLow;
      default:
        return "";
    }
  };

  /** The test has played out: show it, judge it, and tick it if it served the customer for the right reason. */
  const finish = (o: Outcome, picked: Reason, n: number) => {
    setBusy(false);
    setRun(null);
    setResults((r) => ({ ...r, [o.customer]: o }));
    if (o.plan.orbit) setSeen((s) => ({ ...s, [o.plan.orbit as Route]: true }));
    // The first call through either orbit answers the prediction, and the
    // prediction card makes its own sound.
    const reveals = !revealedBy && o.customer !== "tv" && o.ms !== null;
    if (reveals) setRevealedBy(o.customer);
    if (o.ring) setRingRevealed(true);
    const right = RIGHT[o.customer];
    const extra = o.ring && o.ring.covered ? o.ring.count - RING_NEEDED : 0;
    let verdict: Judged;
    if (!o.served) {
      verdict = "no";
      say("wrong", failure(o));
    } else if (picked !== right.reason) {
      verdict = "reason";
      say("wrong", wrongReason(o.customer, picked));
    } else if (extra > 0) {
      verdict = "extra";
      say("wrong", copy.notices.extra(RING_NEEDED));
    } else {
      verdict = "served";
      const ok = copy.notices.ok[o.customer];
      say("ok", typeof ok === "function" ? ok(o.plan.count) : ok);
      mark(o.customer, proofFor(o, n));
    }
    setJudged((j) => ({ ...j, [o.customer]: verdict }));
    // A reason that didn't hold, or one given for the wrong orbit, has to be chosen again.
    if (verdict === "reason" || (verdict === "no" && o.plan.orbit !== right.orbit)) {
      setReasons((r) => ({ ...r, [o.customer]: null }));
    }
    if (verdict !== "served" && !reveals) cue("wrong");
  };

  const needsGuess = customer === "farm" && !guess;
  const needsRingGuess = customer === "farm" && plan.orbit === "low" && !ringGuess;
  const lockedReason = !plan.orbit
    ? copy.plan.locked.orbit
    : !ready(customer, plan)
      ? copy.plan.locked.relay
      : needsGuess
        ? copy.plan.locked.guess
        : needsRingGuess
          ? copy.plan.locked.ringGuess
          : !reason
            ? copy.plan.locked.reason
            : null;
  const canGo = !busy && !lockedReason && !prove;

  const connect = () => {
    if (!canGo || !reason) return;
    const o = outcomeOf(customer, plan);
    const n = tests[customer] + 1;
    setTests((c) => ({ ...c, [customer]: n }));
    setStationOpen(false);
    setNotice(null);
    setLive(o);
    setJudged((j) => ({ ...j, [customer]: null }));
    if (timer.current) window.clearTimeout(timer.current);
    if (support.reducedMotion) {
      finish(o, reason, n);
      return;
    }
    const duration = testDuration(o);
    setRun({ start: frameClock(), duration });
    setBusy(true);
    timer.current = window.setTimeout(() => finish(o, reason, n), duration);
  };

  /** Change the plan for the customer being served; an old result no longer applies. */
  const edit = (change: Partial<Plan>) => {
    if (busy) return;
    setPlans((p) => ({ ...p, [customer]: { ...p[customer], ...change } }));
    setResults((r) => ({ ...r, [customer]: null }));
    setJudged((j) => ({ ...j, [customer]: null }));
    if (live?.customer === customer) setLive(null);
  };

  const pickReason = (r: Reason) => {
    if (busy) return;
    setReasons((x) => ({ ...x, [customer]: r }));
  };

  const pickCustomer = (c: Customer) => {
    if (busy) return;
    setCustomer(c);
    setStationOpen(false);
  };

  const setCount = (n: number) => edit({ count: Math.min(RING_MAX, Math.max(RING_MIN, n)) });

  /* ------------------------------------------------------------ prove it */

  const startProve = () => {
    if (busy) return;
    setStationOpen(false);
    setNotice(null);
    const empty: ProvePick = { orbit: null, reason: null };
    setProve({ picks: { farm: empty, ship: empty, tv: empty }, checks: 0, verdict: null });
  };

  const provePick = (c: Customer, change: Partial<ProvePick>) =>
    setProve((p) => (p ? { ...p, verdict: null, picks: { ...p.picks, [c]: { ...p.picks[c], ...change } } } : p));

  const proveReady = !!prove && CUSTOMERS.every((c) => prove.picks[c].orbit && prove.picks[c].reason);

  const checkProve = () => {
    if (!prove || !proveReady) return;
    const checks = prove.checks + 1;
    const verdict = {} as Record<Customer, string | null>;
    for (const c of CUSTOMERS) {
      const { orbit, reason: r } = prove.picks[c];
      verdict[c] = orbit !== RIGHT[c].orbit ? copy.prove.orbitWrong[c] : r !== RIGHT[c].reason ? wrongReason(c, r!) : null;
    }
    const wrong = CUSTOMERS.filter((c) => verdict[c]);
    if (wrong.length) {
      setProve({ ...prove, checks, verdict });
      say("wrong", `${copy.customers[wrong[0]].name}: ${verdict[wrong[0]]}`);
      return;
    }
    const extra = checks > 1 ? copy.prove.retried(checks) : "";
    for (const c of CUSTOMERS) mark(c, copy.prove.proofs[c] + extra);
    setProve(null);
    say("ok", copy.prove.allRight);
  };

  /* ----------------------------------------------------------- show me */

  const showMe = () => {
    const H = copy.hints;
    if (prove) return say("info", H.prove);
    if (done[customer]) {
      const next = CUSTOMERS.find((c) => !done[c]);
      if (next) {
        pickCustomer(next);
        return say("info", H.next(copy.customers[next].who));
      }
    }
    const right = RIGHT[customer];
    if (needsGuess) return say("info", H.guess);
    if (plan.orbit !== right.orbit) {
      setHovered(right.orbit);
      return say("info", customer === "tv" ? H.tv : H.call);
    }
    if (customer === "ship" && plan.relay !== "laser") return say("info", H.relay);
    if (needsRingGuess || (customer === "farm" && plan.count !== RING_NEEDED && judged.farm !== null)) return say("info", H.ring(PASS, LAP));
    if (!reason) return say("info", H.reason);
    say("info", H.go);
  };

  /* ---------------------------------------------------------------- panel */

  const P = copy.predict;
  const answer = revealedBy ? P.answer : null;
  const orbitSaid = predictionProof(PREDICT_OPTIONS, guess, answer);
  const ringAnswer = ringRevealed ? String(RING_NEEDED) : null;
  const ringSaid = predictionProof(RING_OPTIONS, ringGuess, ringAnswer);

  const orbitCard = (
    <PredictCard
      palette={palette}
      question={P.question}
      options={PREDICT_OPTIONS}
      picked={guess}
      onPick={setGuess}
      answer={answer}
      explain={P.explain}
      missed={!!answer && !guess}
    />
  );
  const ringCard = (
    <PredictCard
      palette={palette}
      question={copy.ring.question}
      options={RING_OPTIONS}
      picked={ringGuess}
      onPick={setRingGuess}
      answer={ringAnswer}
      explain={copy.ring.explain(PASS, LAP, RING_NEEDED)}
    />
  );

  const proveCard = prove && (
    <div className="rounded-xl border-2 p-3.5" style={{ borderColor: palette.signal }}>
      <p className="text-xs font-bold uppercase tracking-wide" style={{ color: palette.signal }}>
        {copy.prove.title}
      </p>
      <p className="mt-1 text-[15px] font-semibold leading-snug" style={{ color: palette.text }}>
        {copy.prove.body}
      </p>
      <div className="mt-2 space-y-3">
        {CUSTOMERS.map((c) => {
          const pick = prove.picks[c];
          const v = prove.verdict?.[c];
          return (
            <fieldset key={c} className="space-y-1.5">
              <legend className="text-sm font-semibold" style={{ color: palette.text }}>
                {copy.customers[c].name}
                {prove.verdict && (
                  <span className="ml-2" style={{ color: v ? palette.danger : palette.ok }}>
                    {v ? `✗ ${copy.prove.wrong}` : `✓ ${copy.prove.right}`}
                  </span>
                )}
              </legend>
              <div role="radiogroup" aria-label={`${copy.customers[c].name}: ${copy.plan.orbit}`} className="flex flex-wrap gap-1.5">
                {ROUTES.map((r) => (
                  <SceneButton key={r} palette={palette} role="radio" aria-checked={pick.orbit === r} active={pick.orbit === r} onClick={() => provePick(c, { orbit: r })}>
                    {copy.orbits[r].name}
                  </SceneButton>
                ))}
              </div>
              <div role="radiogroup" aria-label={`${copy.customers[c].name}: ${copy.plan.reason.title}`} className="flex flex-wrap gap-1.5">
                {REASONS.map((r) => (
                  <SceneButton key={r} palette={palette} role="radio" aria-checked={pick.reason === r} active={pick.reason === r} onClick={() => provePick(c, { reason: r })}>
                    {copy.reasons[r]}
                  </SceneButton>
                ))}
              </div>
              {v && (
                <p className="text-sm" style={{ color: palette.muted }}>
                  {v}
                </p>
              )}
            </fieldset>
          );
        })}
      </div>
    </div>
  );

  // The farm's guesses come before its first test. Ship and TV need none.
  const predict = prove
    ? proveCard
    : customer === "farm"
      ? plan.orbit === "low" && guess
        ? ringCard
        : orbitCard
      : null;

  const C = copy.customers[customer];
  const choice = (on: boolean, label: string, act: () => void, key: string) => (
    <SceneButton key={key} palette={palette} active={on} aria-pressed={on} onClick={act} disabled={busy}>
      {label}
    </SceneButton>
  );

  const stepper = (
    <div className="flex items-center gap-2">
      <SceneButton palette={palette} aria-label={copy.plan.ring.fewer} onClick={() => setCount(plan.count - 1)} disabled={busy || plan.count <= RING_MIN}>
        <Minus className="h-4 w-4" aria-hidden />
      </SceneButton>
      <span className="min-w-[6.5rem] text-center text-sm font-semibold tabular-nums" style={{ color: palette.text }} aria-live="polite">
        {copy.plan.ring.value(plan.count)}
      </span>
      <SceneButton palette={palette} aria-label={copy.plan.ring.more} onClick={() => setCount(plan.count + 1)} disabled={busy || plan.count >= RING_MAX}>
        <Plus className="h-4 w-4" aria-hidden />
      </SceneButton>
    </div>
  );

  const ringControl = customer === "farm" && plan.orbit === "low" && (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {copy.plan.ring.title}
      </p>
      <p className="text-sm" style={{ color: palette.muted }}>
        {copy.plan.ring.body(PASS, LAP)}
      </p>
      <input
        type="range"
        min={RING_MIN}
        max={RING_MAX}
        step={1}
        value={plan.count}
        disabled={busy}
        onChange={(e) => setCount(Number(e.target.value))}
        aria-label={copy.plan.ring.slider}
        aria-valuetext={copy.plan.ring.value(plan.count)}
        className="w-full [@media(pointer:coarse)]:min-h-11"
        style={{ accentColor: palette.signal }}
      />
      {stepper}
    </div>
  );

  const relayControl = customer === "ship" && plan.orbit === "low" && (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {copy.plan.relay.title}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {(["down", "laser"] as Relay[]).map((r) => choice(plan.relay === r, copy.plan.relay.options[r], () => edit({ relay: r }), r))}
      </div>
    </div>
  );

  const reasonControl = plan.orbit && (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {copy.plan.reason.title}
      </p>
      <div role="radiogroup" aria-label={copy.plan.reason.title} className="flex flex-wrap gap-1.5">
        {REASONS.map((r) => (
          <SceneButton key={r} palette={palette} role="radio" aria-checked={reason === r} active={reason === r} onClick={() => pickReason(r)} disabled={busy}>
            {copy.reasons[r]}
          </SceneButton>
        ))}
      </div>
    </div>
  );

  const planCard = (
    <div className="space-y-3">
      <PanelText palette={palette} title={C.title}>
        <p>{C.need}</p>
      </PanelText>
      <div className="space-y-1.5">
        <p className="text-sm font-semibold" style={{ color: palette.text }}>
          {copy.plan.orbit}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ROUTES.map((r) => choice(plan.orbit === r, copy.plan.choose(copy.orbits[r].name, km(ORBITS[r].altitudeKm)), () => edit({ orbit: r }), r))}
        </div>
        {plan.orbit && (
          <p className="text-sm" style={{ color: palette.muted }}>
            {plan.orbit === "low" ? copy.orbits.low.about(LAP, PASS) : copy.orbits.high.about}
          </p>
        )}
      </div>
      {relayControl}
      {ringControl}
      {reasonControl}
    </div>
  );

  const R = copy.results;
  const resultText = (o: Outcome): string[] => {
    switch (o.verdict) {
      case "call-ok":
      case "call-gaps": {
        const ring = o.ring!;
        const lines = [R.callDelay(LOW_KM)];
        lines.push(ring.covered ? R.callOk(ring.count) : R.callGaps(ring.count, copy.span(ring.gapMin), String(Math.floor(ring.upShare * 100))));
        if (ring.covered && ring.count > RING_NEEDED) lines.push(R.extra(RING_NEEDED));
        return lines;
      }
      case "call-lag":
        return [R.lag(HIGH_KM)];
      case "ship-stranded":
        return [R.stranded];
      case "ship-laser":
        return [R.laser(copy.plainMs(o.ms ?? 0))];
      case "tv-ok":
        return [R.tvOk];
      case "tv-low":
        return [R.tvLow(PASS)];
    }
  };

  const timeline = shown?.ring && <Timeline palette={palette} count={shown.ring.count} run={busy && live?.customer === customer ? run : null} />;

  const verdict = judged[customer];
  const result = shown && shownT >= 1 && verdict && (
    <div className="rounded-xl border p-3.5" style={{ borderColor: verdict === "served" ? palette.ok : palette.danger }}>
      <p className="text-sm font-bold" style={{ color: verdict === "served" ? palette.ok : palette.danger }}>
        {verdict === "served" ? `✓ ${R.served}` : `✗ ${verdict === "reason" ? R.worksWrongWhy : verdict === "extra" ? R.extraTitle : R.notYet}`}
      </p>
      <div className="mt-1 space-y-1.5 text-sm leading-relaxed" style={{ color: palette.text }}>
        {resultText(shown).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );

  const compare = (
    <details className="group rounded-xl border px-3.5 py-1" style={{ borderColor: palette.line }}>
      <summary className="flex cursor-pointer items-center py-2 text-sm font-semibold [@media(pointer:coarse)]:min-h-11" style={{ color: palette.text }}>
        {copy.table.toggle}
      </summary>
      <table className="mb-2 w-full text-left text-sm">
        <thead>
          <tr style={{ color: palette.muted }}>
            <th className="pb-1 font-medium">{copy.table.orbit}</th>
            <th className="pb-1 text-right font-medium">{copy.table.each}</th>
            <th className="pb-1 text-right font-medium">{copy.table.sees}</th>
          </tr>
        </thead>
        <tbody>
          {ROUTES.map((r) => (
            <tr key={r} style={{ color: palette.text }}>
              <td className="py-0.5">
                {copy.orbits[r].name}
                <span className="block text-[13px] tabular-nums" style={{ color: palette.muted }}>
                  {copy.orbits[r].height(km(ORBITS[r].altitudeKm))}
                </span>
              </td>
              <td className="py-0.5 text-right tabular-nums" style={{ color: seen[r] ? palette.signal : palette.muted }}>
                {seen[r] ? copy.table.ms(ORBITS[r].shortMs) : copy.table.unknown}
              </td>
              <td className="py-0.5 text-right tabular-nums" style={{ color: seen[r] ? palette.signal : palette.muted }}>
                {seen[r] ? copy.table.pct(ORBITS[r].coverPct) : copy.table.unknown}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mb-2 text-[13px]" style={{ color: palette.muted }}>
        {copy.table.caption(String(CALL_LIMIT_MS))}
      </p>
    </details>
  );

  const station = stationOpen && (
    <div className="space-y-2">
      <PanelText palette={palette} title={copy.panel.station.title}>
        {copy.panel.station.body.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </PanelText>
      <SceneButton palette={palette} onClick={() => setStationOpen(false)}>
        {copy.panel.station.close}
      </SceneButton>
    </div>
  );

  const nothingYet = !guess && !Object.values(results).some(Boolean) && !live && !prove;

  /* ------------------------------------------------------ the stage bar */

  const P2 = copy.plan;
  const barLabel = (text: string) => (
    <span className="text-sm font-semibold" style={{ color: palette.text }}>
      {text}
    </span>
  );
  const connectButton = (
    <SceneButton palette={palette} tone="primary" onClick={connect} disabled={!canGo} lockedReason={busy ? null : lockedReason}>
      <Satellite className="h-4 w-4" aria-hidden />
      {busy ? P2.testing : P2.go}
    </SceneButton>
  );
  let actions: React.ReactNode;
  if (prove) {
    actions = (
      <>
        <SceneButton palette={palette} onClick={() => setProve(null)}>
          {copy.prove.leave}
        </SceneButton>
        <SceneButton palette={palette} tone="primary" onClick={checkProve} disabled={!proveReady} lockedReason={copy.prove.locked}>
          {copy.prove.check}
        </SceneButton>
      </>
    );
  } else if (busy || done[customer]) {
    actions = busy ? connectButton : null;
  } else if (!plan.orbit) {
    actions = (
      <>
        {barLabel(P2.pickOrbit)}
        {ROUTES.map((r) => choice(false, copy.orbits[r].name, () => edit({ orbit: r }), r))}
      </>
    );
  } else if (!ready(customer, plan)) {
    actions = (
      <>
        {barLabel(P2.relay.short)}
        {(["down", "laser"] as Relay[]).map((r) => choice(false, P2.relay.shortOptions[r], () => edit({ relay: r }), r))}
      </>
    );
  } else if (!reason && !needsGuess && !needsRingGuess) {
    actions = (
      <>
        {barLabel(P2.reason.short)}
        {REASONS.map((r) => choice(false, copy.reasons[r], () => pickReason(r), r))}
      </>
    );
  } else {
    actions = (
      <>
        {customer === "farm" && plan.orbit === "low" && stepper}
        {connectButton}
      </>
    );
  }

  const PR = copy.prompts;
  const prompt = prove
    ? PR.prove
    : busy
      ? PR.busy
      : done[customer]
        ? PR.next
        : !plan.orbit
          ? PR.orbit(C.who)
          : !ready(customer, plan)
            ? PR.relay
            : needsGuess
              ? PR.guess
              : needsRingGuess
                ? PR.ringGuess
                : !reason
                  ? PR.reason
                  : PR.go;

  const tasks: SceneTask[] = CUSTOMERS.map((id) => ({
    id,
    label: copy.tasks[id],
    done: !!done[id],
    proof:
      done[id] &&
      [done[id], revealedBy === id ? orbitSaid : null, id === "farm" ? ringSaid : null].filter(Boolean).join(" "),
  }));

  const viewProps: OrbitViewProps = {
    customer,
    plan,
    shown,
    t: shownT,
    run: busy && live?.customer === customer ? run : null,
    busy,
    served: { farm: !!done.farm, ship: !!done.ship, tv: !!done.tv },
    seen,
    stationOpen,
    hovered,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onCustomer: pickCustomer,
    onOrbit: (r) => {
      setStationOpen(false);
      if (prove) return;
      if (plan.orbit !== r) edit({ orbit: r });
    },
    onStation: () => setStationOpen(true),
    onHover: setHovered,
    onMiss: () => setStationOpen(false),
  };

  return (
    <SceneFrame
      brand={brand}
      palette={palette}
      title={copy.title}
      view={view}
      onViewChange={(next) => {
        // The pointer can't still be over something in a view that's gone.
        setHovered(null);
        setView(next);
      }}
      canUse3D={support.webgl}
      toolbar={
        <>
          <div role="group" aria-label={copy.toolbar.label} className="flex flex-wrap gap-2">
            {CUSTOMERS.map((c) => (
              <SceneButton key={c} palette={palette} active={customer === c} aria-pressed={customer === c} onClick={() => pickCustomer(c)} disabled={busy && customer !== c}>
                {copy.customers[c].name}
                {done[c] && (
                  <>
                    <span aria-hidden style={{ color: customer === c ? undefined : palette.ok }}>
                      ✓
                    </span>
                    <span className="sr-only">, {copy.diagram.served}</span>
                  </>
                )}
              </SceneButton>
            ))}
          </div>
          <span className="ml-auto text-[13px]" style={{ color: palette.muted }}>
            {copy.toolbar.scale}
          </span>
        </>
      }
      why={copy.why}
      prompt={prompt}
      predict={predict}
      notice={notice}
      actions={actions}
      hint={{ onShow: showMe }}
      takeaway={copy.takeaway}
      proveIt={{ onStart: startProve }}
      panel={
        <>
          {station}
          {nothingYet && (
            <PanelText palette={palette} title={copy.panel.intro.title}>
              <p>{copy.panel.intro.body}</p>
            </PanelText>
          )}
          {!prove && planCard}
          {timeline}
          {result}
          {compare}
        </>
      }
      tasks={tasks}
      share={{ headline: SHARE.headline }}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Orbit3D {...viewProps} /> : <OrbitFlat {...viewProps} />}
    </SceneFrame>
  );
}

/**
 * The farm's next SIM_MIN minutes: when the call is up and when it drops, with
 * a marker that plays through it. The marker moves on its own frame loop, so
 * nothing else redraws while it plays. Dropped stretches are striped, not just red.
 */
function Timeline({ palette, count, run }: { palette: SceneProps["palette"]; count: number; run: OrbitRun | null }) {
  const spans = upSpans(count);
  const T = copy.timeline;
  const dim = useRef<HTMLSpanElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const p = runProgress(run);
      if (dim.current) dim.current.style.width = `${(1 - p) * 100}%`;
      if (marker.current) {
        marker.current.style.left = `${p * 100}%`;
        marker.current.style.display = p < 1 ? "block" : "none";
      }
      if (p < 1) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [run]);
  const stripes = `repeating-linear-gradient(135deg, ${palette.danger} 0 5px, rgba(0,0,0,0.45) 5px 8px)`;
  return (
    <div>
      <p className="text-[13px] font-semibold" style={{ color: palette.muted }}>
        {T.label(SIM_MIN)}
      </p>
      <div className="relative mt-1.5 h-4 overflow-hidden rounded" style={{ background: stripes }} aria-hidden>
        {spans.map(([a, b]) => (
          <span key={a} className="absolute inset-y-0" style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%`, background: palette.ok }} />
        ))}
        {/* What hasn't played yet stays dim. */}
        <span ref={dim} className="absolute inset-y-0 right-0" style={{ width: "0%", background: palette.raised }} />
        <span ref={marker} className="absolute inset-y-0 w-0.5" style={{ left: "100%", display: "none", background: palette.text }} />
      </div>
      <div className="mt-1 flex justify-between text-[13px] tabular-nums" style={{ color: palette.muted }}>
        <span>{T.now(0)}</span>
        <span className="flex gap-3">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: palette.ok }} />
            {T.up}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: stripes }} />
            {T.down}
          </span>
        </span>
        <span>{T.now(SIM_MIN)}</span>
      </div>
    </div>
  );
}
