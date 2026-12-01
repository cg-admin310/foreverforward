"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Lock, LockOpen, RotateCcw, Search, Send } from "lucide-react";
import { PanelText, SceneButton, SceneFrame, SceneLoading, frameClock, useSceneView, type SceneTask } from "../shared";
import type { SceneProps } from "../theme";
import { JourneyFlat } from "./view-flat";
import { StopCard } from "./stop-card";
import { journeyCopy as copy, stopName } from "./copy";
import { ADDRESSES, SITE, SITE_IP, VPN_IP, hasNode, type JourneyNodeId, type Place } from "./model";

const Journey3D = dynamic(() => import("./view-3d"), { ssr: false, loading: () => <SceneLoading /> });

export type Phase = "idle" | "lookup" | "looked" | "sending" | "arrived";

export interface JourneyViewProps {
  place: Place;
  tunnel: boolean;
  phase: Phase;
  t: number;
  /** The stop whose "What this stop knows" card is open. */
  selected: JourneyNodeId | null;
  /** The stop under the pointer or the keyboard focus, shared by both views. */
  hovered: JourneyNodeId | null;
  palette: SceneProps["palette"];
  brand: SceneProps["brand"];
  reducedMotion: boolean;
  /** Open a stop's card, or close it with null. */
  onSelect: (id: JourneyNodeId | null) => void;
  onHover: (id: JourneyNodeId | null) => void;
}

/** How long each part plays, in milliseconds. The lookup has farther to go when it travels through the tunnel. */
const DURATION = { lookup: 2600, lookupTunnel: 3800, sending: 5200 };

export default function MessageJourneyScene({ config, brand, palette, onEvent }: SceneProps) {
  const { view, setView, support } = useSceneView();
  const [place, setPlace] = useState<Place>(config.place === "cafe" ? "cafe" : "home");
  const [tunnel, setTunnel] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [t, setT] = useState(0);
  const [selected, setSelected] = useState<JourneyNodeId | null>(null);
  const [hovered, setHovered] = useState<JourneyNodeId | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const frame = useRef<number | null>(null);

  useEffect(() => () => void (frame.current && cancelAnimationFrame(frame.current)), []);

  const mark = (id: string) => {
    if (done[id]) return;
    setDone((d) => ({ ...d, [id]: true }));
    onEvent?.({ type: "task", id });
  };

  /** Plays one phase from 0 to 1, or jumps straight to the end when motion is reduced. */
  const play = (next: "lookup" | "sending", after: Phase) => {
    if (frame.current) cancelAnimationFrame(frame.current);
    setPhase(next);
    if (support.reducedMotion) {
      setT(1);
      setPhase(after);
      return;
    }
    const duration = next === "sending" ? DURATION.sending : tunnel ? DURATION.lookupTunnel : DURATION.lookup;
    const start = frameClock();
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      setT(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else setPhase(after);
    };
    setT(0);
    frame.current = requestAnimationFrame(tick);
  };

  const reset = (nextPlace = place, nextTunnel = tunnel) => {
    if (frame.current) cancelAnimationFrame(frame.current);
    setPlace(nextPlace);
    setTunnel(nextTunnel);
    setPhase("idle");
    setT(0);
    // An open card stays open when the setup changes, so it can be compared
    // with the tunnel on and off, unless its stop is no longer there.
    setSelected((s) => (s && hasNode(s, nextPlace, nextTunnel) ? s : null));
    setHovered(null);
  };

  const lookUp = () => {
    mark("lookup");
    setSelected(null);
    play("lookup", "looked");
  };
  const send = () => {
    mark("send");
    if (place === "cafe" && tunnel) mark("tunnel");
    setSelected(null);
    play("sending", "arrived");
  };
  const select = (id: JourneyNodeId | null) => {
    if (id) mark("stop");
    setSelected(id);
  };

  let panel: React.ReactNode;
  if (selected) {
    panel = <StopCard id={selected} place={place} tunnel={tunnel} palette={palette} onClose={() => setSelected(null)} />;
  } else if (phase === "idle") {
    panel = (
      <PanelText palette={palette} title={copy.panel.idle.title}>
        {copy.panel.idle.body(SITE).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </PanelText>
    );
  } else if (phase === "lookup" || phase === "looked") {
    panel = (
      <PanelText palette={palette} title={copy.panel.lookup.title}>
        <p>{copy.panel.lookup.ask(SITE)}</p>
        {tunnel && <p>{copy.panel.lookup.tunnel}</p>}
        {(phase === "looked" || t > 0.5) && (
          <p>
            {copy.panel.lookup.answerBefore}
            <span className="font-semibold" style={{ color: palette.signal }}>
              {SITE_IP}
            </span>
            {copy.panel.lookup.answerAfter}
          </p>
        )}
      </PanelText>
    );
  } else if (phase === "sending") {
    panel = (
      <PanelText palette={palette} title={copy.panel.sending.title}>
        <p>{copy.panel.sending.body}</p>
        <p>{copy.panel.sending.padlock}</p>
        {tunnel && <p>{copy.panel.sending.tunnel(VPN_IP)}</p>}
      </PanelText>
    );
  } else {
    panel = (
      <PanelText palette={palette} title={copy.panel.arrived.title}>
        <p>{copy.panel.arrived.body}</p>
        {tunnel && <p>{copy.panel.arrived.tunnel}</p>}
      </PanelText>
    );
  }

  const wifiNote =
    place === "cafe" ? (
      <div className="rounded-lg p-3 text-sm" style={{ background: palette.raised }}>
        <p className="font-semibold" style={{ color: palette.text }}>
          {tunnel ? copy.wifiNote.on.title : copy.wifiNote.off.title}
        </p>
        <p className="mt-1" style={{ color: palette.muted }}>
          {tunnel ? copy.wifiNote.on.body : copy.wifiNote.off.body(SITE)}
        </p>
      </div>
    ) : null;

  const addresses = (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      <dt style={{ color: palette.muted }}>{stopName("phone", place, SITE)}</dt>
      <dd style={{ color: palette.text }}>{copy.addresses.private(ADDRESSES[place].private)}</dd>
      <dt style={{ color: palette.muted }}>{stopName("wifi", place, SITE)}</dt>
      <dd style={{ color: palette.text }}>{copy.addresses.public(ADDRESSES[place].public)}</dd>
    </dl>
  );

  const busy = phase === "lookup" || phase === "sending";
  const action =
    phase === "idle" ? (
      <SceneButton palette={palette} tone="primary" onClick={lookUp} disabled={busy}>
        <Search className="h-4 w-4" aria-hidden />
        {copy.toolbar.lookUp}
      </SceneButton>
    ) : phase === "looked" ? (
      <SceneButton palette={palette} tone="primary" onClick={send}>
        <Send className="h-4 w-4" aria-hidden />
        {copy.toolbar.send}
      </SceneButton>
    ) : (
      <SceneButton palette={palette} tone="primary" onClick={() => reset()} disabled={busy}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {copy.toolbar.reset}
      </SceneButton>
    );

  const tasks: SceneTask[] = [
    { id: "lookup", label: copy.tasks.lookup, done: !!done.lookup },
    { id: "send", label: copy.tasks.send, done: !!done.send },
    { id: "tunnel", label: copy.tasks.tunnel, done: !!done.tunnel },
    { id: "stop", label: copy.tasks.stop, done: !!done.stop },
  ];

  const viewProps: JourneyViewProps = {
    place,
    tunnel,
    phase,
    t,
    selected,
    hovered,
    palette,
    brand,
    reducedMotion: support.reducedMotion,
    onSelect: select,
    onHover: setHovered,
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
          {(["home", "cafe"] as Place[]).map((p) => (
            <SceneButton key={p} palette={palette} active={p === place} onClick={() => reset(p)} disabled={busy}>
              {copy.toolbar.place[p]}
            </SceneButton>
          ))}
          <SceneButton palette={palette} active={tunnel} aria-pressed={tunnel} onClick={() => reset(place, !tunnel)} disabled={busy}>
            {tunnel ? <Lock className="h-4 w-4" aria-hidden /> : <LockOpen className="h-4 w-4" aria-hidden />}
            {tunnel ? copy.toolbar.tunnel.on : copy.toolbar.tunnel.off}
          </SceneButton>
          <span className="ml-auto">{action}</span>
        </>
      }
      panel={
        <>
          {panel}
          {addresses}
          {wifiNote}
        </>
      }
      tasks={tasks}
      height={view === "diagram" ? "auto" : undefined}
    >
      {!support.ready ? <SceneLoading /> : view === "3d" ? <Journey3D {...viewProps} /> : <JourneyFlat {...viewProps} />}
    </SceneFrame>
  );
}
