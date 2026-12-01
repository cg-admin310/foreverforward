"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Satellite } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, SceneLoading, frameClock, useSceneView, type SceneTask } from "../shared";
import type { SceneProps } from "../theme";
import { OrbitFlat } from "./view-flat";
import { ORBITS, ROUTES, type Route, type Target } from "./model";
import { orbitCopy as copy } from "./copy";

const Orbit3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

/** What the side panel is explaining: one of the orbits, or the ground station. */
export type OrbitCard = Route | "station";

export interface OrbitViewProps {
  /** The orbit the last signal went through, if one has been sent. */
  route: Route | null;
  /** How far along that signal is, 0 to 1. */
  t: number;
  /** The orbit the home dish will send through next. */
  chosen: Route;
  card: OrbitCard | null;
  /** Which orbits have had a signal arrive, so their delay can be shown. */
  sent: Record<Route, boolean>;
  /** A signal is on its way. */
  busy: boolean;
  /** What the pointer or keyboard focus is on, shared by both views. */
  hovered: Target | null;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  /** Choose an orbit and open its card (tapping a satellite). */
  onChoose: (r: Route) => void;
  /** Send through the chosen orbit (tapping the home dish). */
  onSend: () => void;
  /** Open the ground station's card. */
  onStation: () => void;
  onHover: (target: Target | null) => void;
  /** A tap on nothing: close the card. */
  onMiss: () => void;
}

export default function OrbitScene({ brand, palette, onEvent }: SceneProps) {
  const { view, setView, support } = useSceneView();
  const [route, setRoute] = useState<Route | null>(null);
  const [t, setT] = useState(0);
  const [chosen, setChosen] = useState<Route>("low");
  const [card, setCard] = useState<OrbitCard | null>(null);
  const [sent, setSent] = useState<Record<Route, boolean>>({ low: false, high: false });
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [hovered, setHovered] = useState<Target | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => () => void (frame.current && cancelAnimationFrame(frame.current)), []);

  const busy = route !== null && t < 1;

  const mark = (id: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    onEvent?.({ type: "task", id });
  };

  const send = (r: Route, fromDish = false) => {
    if (busy) return;
    mark(r);
    if (fromDish) mark("dish");
    setChosen(r);
    setCard(null);
    setRoute(r);
    if (frame.current) cancelAnimationFrame(frame.current);
    if (support.reducedMotion) {
      setT(1);
      setSent((s) => ({ ...s, [r]: true }));
      return;
    }
    const start = frameClock();
    // The high route takes visibly longer, like the real thing.
    const duration = r === "high" ? 3600 : 1600;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      setT(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else setSent((s) => ({ ...s, [r]: true }));
    };
    setT(0);
    frame.current = requestAnimationFrame(tick);
  };

  const choose = (r: Route) => {
    mark("pick");
    setChosen(r);
    setCard(r);
  };

  let panel: React.ReactNode;
  if (card === "station") {
    panel = (
      <PanelText palette={palette} title={copy.panel.station.title}>
        {copy.panel.station.body.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </PanelText>
    );
  } else if (card) {
    const o = copy.orbits[card];
    panel = (
      <PanelText palette={palette} title={o.satellite}>
        <p>{copy.panel.card.height(ORBITS[card].altitudeKm.toLocaleString(), o.period)}</p>
        <p>{o.about}</p>
        <p style={{ color: palette.text }}>{copy.panel.card.next}</p>
      </PanelText>
    );
  } else if (route) {
    const o = copy.orbits[route];
    panel = (
      <PanelText palette={palette} title={o.through}>
        <p>{copy.panel.sent.trip(ORBITS[route].altitudeKm.toLocaleString(), o.delay(ORBITS[route].roundMs), o.typical)}</p>
        <p>{o.feel}</p>
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={copy.panel.intro.title}>
        {copy.panel.intro.body.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </PanelText>
    );
  }

  const compare = (
    <table className="w-full text-left text-sm">
      <thead>
        <tr style={{ color: palette.muted }}>
          <th className="pb-1 font-medium">{copy.table.orbit}</th>
          <th className="pb-1 font-medium">{copy.table.height}</th>
          <th className="pb-1 text-right font-medium">{copy.table.shortest}</th>
        </tr>
      </thead>
      <tbody>
        {ROUTES.map((r) => (
          <tr key={r} style={{ color: palette.text }}>
            <td className="py-0.5">{copy.orbits[r].name}</td>
            <td className="py-0.5 tabular-nums">{copy.table.km(ORBITS[r].altitudeKm.toLocaleString())}</td>
            <td className="py-0.5 text-right tabular-nums" style={{ color: sent[r] ? palette.signal : palette.muted }}>
              {sent[r] ? copy.table.ms(ORBITS[r].shortMs) : copy.table.unknown}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const tasks: SceneTask[] = [
    { id: "low", label: copy.tasks.low, done: !!done.low },
    { id: "high", label: copy.tasks.high, done: !!done.high },
    { id: "pick", label: copy.tasks.pick, done: !!done.pick },
    { id: "dish", label: copy.tasks.dish, done: !!done.dish },
  ];

  const viewProps: OrbitViewProps = {
    route,
    t,
    chosen,
    card,
    sent,
    busy,
    hovered,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onChoose: choose,
    onSend: () => send(chosen, true),
    onStation: () => setCard("station"),
    onHover: setHovered,
    onMiss: () => setCard(null),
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
          {ROUTES.map((r) => (
            <SceneButton key={r} palette={palette} tone={chosen === r ? "primary" : "default"} onClick={() => send(r)} disabled={busy}>
              {r === "low" && <Satellite className="h-4 w-4" aria-hidden />}
              {copy.toolbar.send[r]}
            </SceneButton>
          ))}
          <span className="ml-auto text-xs" style={{ color: palette.muted }}>
            {copy.toolbar.scale}
          </span>
        </>
      }
      panel={
        <>
          {panel}
          {compare}
        </>
      }
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Orbit3D {...viewProps} /> : <OrbitFlat {...viewProps} />}
    </SceneFrame>
  );
}
