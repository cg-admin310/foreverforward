"use client";

// Internet from orbit: three customers who each need something different
// from the sky. A farm family who video-call (delay matters, so low orbit,
// with enough satellites that one is always overhead), a ship mid-ocean (no
// ground station in reach, so the satellites pass the signal along by laser),
// and a TV channel (one satellite parked over a continent). The learner picks
// an orbit for each, tests it, and sees the honest result.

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
  type SceneTask,
} from "../shared";
import { cue } from "../feedback";
import type { SceneProps } from "../theme";
import { OrbitFlat } from "./view-flat";
import {
  CALL_LIMIT_MS,
  CUSTOMERS,
  LEO_ACROSS_KM,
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
  testDuration,
  upSpans,
  type Customer,
  type Outcome,
  type Plan,
  type Relay,
  type Route,
  type Target,
} from "./model";
import { orbitCopy as copy, SHARE } from "./copy";

const Orbit3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

const km = (n: number) => n.toLocaleString("en-US");
const roundKm = (n: number, to: number) => km(Math.round(n / to) * to);
const LOW_KM = km(ORBITS.low.altitudeKm);
const HIGH_KM = km(ORBITS.high.altitudeKm);
const SHORE_KM = roundKm(SHIP_SHORE_KM, 10);
const ACROSS_KM = roundKm(LEO_ACROSS_KM, 10);
const LIMIT = String(CALL_LIMIT_MS);
const PREDICT_OPTIONS = copy.predict.options(LOW_KM, HIGH_KM);

/** What both views need to draw the scene. */
export interface OrbitViewProps {
  customer: Customer;
  /** The plan for the customer being served now. */
  plan: Plan;
  /** The test playing now, or the last one for this customer. */
  shown: Outcome | null;
  /** How far the shown test has played, 0 to 1. */
  t: number;
  /** A test is playing. */
  busy: boolean;
  /** Customers already served well. */
  served: Record<Customer, boolean>;
  /** Orbits whose numbers the learner has seen. */
  seen: Record<Route, boolean>;
  stationOpen: boolean;
  /** What the pointer or keyboard focus is on, shared by both views. */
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

export default function OrbitScene({ brand, palette, onEvent }: SceneProps) {
  const { view, setView, support } = useSceneView();
  const [customer, setCustomer] = useState<Customer>("farm");
  const [plans, setPlans] = useState<Record<Customer, Plan>>({ farm: START_PLAN, ship: START_PLAN, tv: START_PLAN });
  // The last test for each customer, kept so switching back shows it.
  const [results, setResults] = useState<Record<Customer, Outcome | null>>(NO_RESULTS);
  // The test playing now, and how far along it is.
  const [live, setLive] = useState<Outcome | null>(null);
  const [t, setT] = useState(0);
  const [seen, setSeen] = useState<Record<Route, boolean>>({ low: false, high: false });
  const [stationOpen, setStationOpen] = useState(false);
  // Each ticked task, with the proof line it earned.
  const [done, setDone] = useState<Record<string, string>>({});
  // The prediction, answered by the first call that goes through either orbit.
  // `revealedBy` is that customer, so their task carries the prediction's line.
  const [guess, setGuess] = useState<string | null>(null);
  const [revealedBy, setRevealedBy] = useState<Customer | null>(null);
  const [hovered, setHovered] = useState<Target | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => () => void (frame.current && cancelAnimationFrame(frame.current)), []);

  const busy = live !== null && t < 1;
  const plan = plans[customer];
  const shown = live && live.customer === customer ? live : results[customer];
  const shownT = live && live.customer === customer ? t : 1;

  const mark = (id: Customer, proof: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: proof }));
    onEvent?.({ type: "task", id });
  };

  const proofFor = (o: Outcome): string => {
    if (o.customer === "farm")
      return copy.proofs.farm(o.plan.count, ORBITS.low.shortMs, ORBITS.high.shortMs, copy.span(PASS_MIN), RING_NEEDED);
    if (o.customer === "ship") return copy.proofs.ship(SHORE_KM, ACROSS_KM, String(Math.round(o.ms ?? 0)));
    return copy.proofs.tv(HIGH_KM, ORBITS.high.coverPct);
  };

  /** The test has played out: show it, and tick it if it served the customer. */
  const finish = (o: Outcome) => {
    setResults((r) => ({ ...r, [o.customer]: o }));
    if (o.plan.orbit) setSeen((s) => ({ ...s, [o.plan.orbit as Route]: true }));
    // The first call through either orbit answers the prediction, and the
    // prediction card makes its own sound, so this one stays quiet.
    const reveals = !revealedBy && o.customer !== "tv" && o.ms !== null;
    if (reveals) setRevealedBy(o.customer);
    if (o.served) mark(o.customer, proofFor(o));
    else if (!reveals) cue("wrong");
  };

  const connect = () => {
    if (busy || !guess || !ready(customer, plan)) return;
    const o = outcomeOf(customer, plan);
    setStationOpen(false);
    setLive(o);
    if (frame.current) cancelAnimationFrame(frame.current);
    if (support.reducedMotion) {
      setT(1);
      finish(o);
      return;
    }
    const start = frameClock();
    const duration = testDuration(o);
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      setT(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else finish(o);
    };
    setT(0);
    frame.current = requestAnimationFrame(tick);
  };

  /** Change the plan for the customer being served; an old result no longer applies. */
  const edit = (change: Partial<Plan>) => {
    if (busy) return;
    setPlans((p) => ({ ...p, [customer]: { ...p[customer], ...change } }));
    setResults((r) => ({ ...r, [customer]: null }));
    if (live?.customer === customer) setLive(null);
  };

  const pickCustomer = (c: Customer) => {
    if (busy) return;
    setCustomer(c);
    setStationOpen(false);
  };

  const setCount = (n: number) => edit({ count: Math.min(RING_MAX, Math.max(RING_MIN, n)) });

  /* ---------------------------------------------------------------- panel */

  const P = copy.predict;
  const answer = revealedBy ? P.answer : null;
  const said = predictionProof(PREDICT_OPTIONS, guess, answer);

  const predict = (
    <PredictCard
      palette={palette}
      question={P.question}
      options={PREDICT_OPTIONS}
      picked={guess}
      onPick={setGuess}
      answer={answer}
      explain={P.explain(ORBITS.low.shortMs, ORBITS.high.shortMs, LIMIT)}
    />
  );

  const C = copy.customers[customer];
  const choice = (on: boolean, label: string, act: () => void, key: string) => (
    <SceneButton key={key} palette={palette} active={on} aria-pressed={on} onClick={act} disabled={busy}>
      {label}
    </SceneButton>
  );

  const ringControl = customer === "farm" && plan.orbit === "low" && (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold" style={{ color: palette.text }}>
        {copy.plan.ring.title}
      </p>
      <p className="text-sm" style={{ color: palette.muted }}>
        {copy.plan.ring.body(copy.span(PASS_MIN))}
      </p>
      <div className="flex items-center gap-2">
        <SceneButton palette={palette} aria-label={copy.plan.ring.fewer} onClick={() => setCount(plan.count - 1)} disabled={busy || plan.count <= RING_MIN}>
          <Minus className="h-4 w-4" aria-hidden />
        </SceneButton>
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
          className="min-w-0 flex-1"
          style={{ accentColor: palette.signal }}
        />
        <SceneButton palette={palette} aria-label={copy.plan.ring.more} onClick={() => setCount(plan.count + 1)} disabled={busy || plan.count >= RING_MAX}>
          <Plus className="h-4 w-4" aria-hidden />
        </SceneButton>
      </div>
      <p className="text-sm font-semibold tabular-nums" style={{ color: palette.signal }}>
        {copy.plan.ring.value(plan.count)}
      </p>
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

  const canGo = !busy && !!guess && ready(customer, plan);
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
            {plan.orbit === "low"
              ? copy.orbits.low.about(copy.span(LEO_PERIOD_MIN), copy.span(PASS_MIN))
              : copy.orbits.high.about}
          </p>
        )}
      </div>
      {ringControl}
      {relayControl}
      <div className="flex flex-wrap items-center gap-2">
        <SceneButton palette={palette} tone="primary" onClick={connect} disabled={!canGo}>
          <Satellite className="h-4 w-4" aria-hidden />
          {busy ? copy.plan.testing : copy.plan.go}
        </SceneButton>
        {!guess && plan.orbit && (
          <span className="text-sm" style={{ color: palette.muted }}>
            {copy.plan.predictFirst}
          </span>
        )}
      </div>
    </div>
  );

  const R = copy.results;
  const resultText = (o: Outcome): string[] => {
    switch (o.verdict) {
      case "call-ok":
      case "call-gaps": {
        const ring = o.ring!;
        const lines = [R.callDelay(LOW_KM, ORBITS.low.shortMs)];
        lines.push(
          ring.covered
            ? R.callOk(ring.count, copy.span(ring.everyMin), copy.span(ring.overlapMin))
            : R.callGaps(ring.count, copy.span(ring.everyMin), copy.span(ring.gapMin), String(Math.floor(ring.upShare * 100)))
        );
        if (ring.covered) lines.push(R.ringNote);
        return lines;
      }
      case "call-lag":
        return [R.lag(HIGH_KM, ORBITS.high.shortMs, String(ORBITS.high.replyMs), LIMIT)];
      case "ship-stranded":
        return [R.stranded(SHORE_KM, ACROSS_KM)];
      case "ship-laser":
        return [R.laser(SHORE_KM, String(Math.round(o.ms ?? 0)))];
      case "tv-ok":
        return [R.tvOk(ORBITS.high.coverPct, ORBITS.high.shortMs)];
      case "tv-low":
        return [R.tvLow(ORBITS.low.coverPct, copy.span(PASS_MIN))];
    }
  };

  const timeline = shown?.ring && (
    <Timeline palette={palette} count={shown.ring.count} t={shownT} />
  );

  const result = shown && shownT >= 1 && (
    <div className="rounded-xl border p-3.5" style={{ borderColor: shown.served ? palette.ok : palette.danger }}>
      <p className="text-sm font-bold" style={{ color: shown.served ? palette.ok : palette.danger }}>
        {shown.served ? R.served : R.notYet}
      </p>
      <div className="mt-1 space-y-1.5 text-sm leading-relaxed" style={{ color: palette.text }}>
        {resultText(shown).map((line) => (
          <p key={line}>{line}</p>
        ))}
        {!shown.served && <p style={{ color: palette.muted }}>{copy.plan.again}</p>}
      </div>
    </div>
  );

  const compare = (
    <div>
      <table className="w-full text-left text-sm">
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
                <span className="block text-xs tabular-nums" style={{ color: palette.muted }}>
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
      <p className="mt-1 text-xs" style={{ color: palette.muted }}>
        {copy.table.caption(LIMIT)}
      </p>
    </div>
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

  const nothingYet = !guess && !Object.values(results).some(Boolean) && !live;

  const tasks: SceneTask[] = CUSTOMERS.map((id) => ({
    id,
    label: copy.tasks[id],
    done: !!done[id],
    proof: done[id] && [done[id], revealedBy === id ? said : null].filter(Boolean).join(" "),
  }));

  const viewProps: OrbitViewProps = {
    customer,
    plan,
    shown,
    t: shownT,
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
                  <span aria-hidden style={{ color: customer === c ? undefined : palette.ok }}>
                    ✓
                  </span>
                )}
              </SceneButton>
            ))}
          </div>
          <span className="ml-auto text-xs" style={{ color: palette.muted }}>
            {copy.toolbar.scale}
          </span>
        </>
      }
      panel={
        <>
          {station}
          {nothingYet && (
            <PanelText palette={palette} title={copy.panel.intro.title}>
              <p>{copy.panel.intro.body}</p>
            </PanelText>
          )}
          {predict}
          {planCard}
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

/** The farm's next SIM_MIN minutes: when the call is up and when it drops, with a marker that plays through it. */
function Timeline({ palette, count, t }: { palette: SceneProps["palette"]; count: number; t: number }) {
  const spans = upSpans(count);
  const T = copy.timeline;
  return (
    <div>
      <p className="text-xs font-semibold" style={{ color: palette.muted }}>
        {T.label(SIM_MIN)}
      </p>
      <div className="relative mt-1.5 h-4 overflow-hidden rounded" style={{ background: palette.danger }} aria-hidden>
        {spans.map(([a, b]) => (
          <span key={a} className="absolute inset-y-0" style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%`, background: palette.ok }} />
        ))}
        {/* What hasn't played yet stays dim. */}
        <span className="absolute inset-y-0 right-0" style={{ width: `${(1 - t) * 100}%`, background: palette.raised }} />
        {t < 1 && <span className="absolute inset-y-0 w-0.5" style={{ left: `${t * 100}%`, background: palette.text }} />}
      </div>
      <div className="mt-1 flex justify-between text-xs tabular-nums" style={{ color: palette.muted }}>
        <span>{T.now(0)}</span>
        <span className="flex gap-3">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: palette.ok }} />
            {T.up}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: palette.danger }} />
            {T.down}
          </span>
        </span>
        <span>{T.now(SIM_MIN)}</span>
      </div>
    </div>
  );
}
