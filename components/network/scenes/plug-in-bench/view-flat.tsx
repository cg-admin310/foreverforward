"use client";

// The bench as a drawing: the laptop from above with its ports on the two
// sides where they really are (every port a button), the gear as cards on the
// side it plugs into, and a drawn cable from each card to its port once it's
// connected (dashed for Bluetooth and Wi-Fi). The monitor and laptop screens
// are small panels that change exactly as they do in 3D. The port map stays
// underneath as the reference.

import { useEffect, useRef, useState } from "react";
import { Bluetooth, Check, Wifi } from "lucide-react";
import { PORTS, PORT_INFO, calledOf, type Device, type Port } from "./model";
import { PORT_COLOR, PortGlyph, PortMap, portFits } from "./port-map";
import type { BenchViewProps } from "./index";
import { COPY } from "./copy";

type Palette = BenchViewProps["palette"];
type Vars = React.CSSProperties & Record<`--${string}`, string>;

/** The side of the laptop a device's cable goes to, so its card sits on that side. */
function sideOf(d: Device): "left" | "right" {
  const first = PORTS.find((p) => d.fits.includes(p.type));
  return first?.side ?? "right";
}

function waysOf(d: Device): string[] {
  const ways: string[] = d.fits.map((t) => PORT_INFO[t].short);
  if (d.wireless === "bluetooth") ways.push(COPY.gear.bluetooth);
  if (d.wireless === "wifi") ways.push(COPY.gear.wifi);
  return ways;
}

function connectionName(c: string | undefined): string | null {
  if (!c) return null;
  if (c === "bluetooth") return COPY.gear.bluetooth;
  if (c === "wifi") return COPY.gear.wifi;
  const port = PORTS.find((p) => p.id === c);
  return port ? `${PORT_INFO[port.type].short}, ${port.side === "left" ? COPY.ports.left : COPY.ports.right}` : null;
}

interface Line {
  id: string;
  d: string;
  color: string;
  dashed: boolean;
}

export function BenchFlat(props: BenchViewProps) {
  const { set, devices, connections, selected, hint, proving, flash, hoveredPort, palette, onDevice, onPort, onHoverPort } = props;
  const wrap = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const selectedDevice = devices.find((d) => d.id === selected) ?? null;
  // The ports the picked device fits only light up once a hint is showing.
  const hintDevice = hint ? selectedDevice : null;
  const left = devices.filter((d) => sideOf(d) === "left");
  const right = devices.filter((d) => sideOf(d) === "right");

  // Cables are drawn between the real positions of the cards and the ports,
  // measured after layout and again whenever anything changes size.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = el.getBoundingClientRect();
        const at = (key: string) => el.querySelector<HTMLElement>(`[data-anchor="${key}"]`)?.getBoundingClientRect() ?? null;
        const out: Line[] = [];
        for (const d of devices) {
          const c = connections[d.id];
          const card = at(`gear-${d.id}`);
          if (!c || !card) continue;
          const cardSide = sideOf(d);
          const sy = card.top + card.height / 2 - box.top;
          let sx = (cardSide === "left" ? card.right : card.left) - box.left;
          let tx: number;
          let ty: number;
          let bend = 0;
          let color: string;
          let dashed = false;
          if (c === "bluetooth") {
            // Bluetooth pairs with the laptop itself.
            const target = at("laptop-body");
            if (!target) continue;
            tx = (cardSide === "left" ? target.left : target.right) - box.left;
            ty = target.top + target.height / 2 - box.top;
            color = "#7FB7FF";
            dashed = true;
          } else if (c === "wifi" && d.id === "router") {
            // The router's own Wi-Fi link is the laptop joining its network.
            // It lands between two port buttons, clear of a Bluetooth link.
            const target = at("laptop-body");
            if (!target) continue;
            tx = (cardSide === "left" ? target.left : target.right) - box.left;
            ty = target.top + target.height * 0.35 - box.top;
            color = palette.signal;
            dashed = true;
          } else if (c === "wifi") {
            // Wi-Fi joins the router, which sits on the right.
            const target = at("gear-router");
            if (!target) continue;
            tx = target.left - box.left;
            ty = target.top + target.height / 2 - box.top;
            if (cardSide === "right") {
              sx = card.left - box.left;
              bend = -48;
            }
            color = palette.signal;
            dashed = true;
          } else {
            const port = PORTS.find((p) => p.id === c);
            const target = at(`port-${c}`);
            if (!port || !target) continue;
            tx = (port.side === "left" ? target.left : target.right) - box.left;
            ty = target.top + target.height / 2 - box.top;
            color = PORT_COLOR[port.type];
          }
          const pull = bend || (tx - sx) * 0.5;
          const c1x = bend ? sx + bend : sx + pull;
          const c2x = bend ? tx + bend : tx - pull;
          out.push({ id: d.id, d: `M ${sx} ${sy} C ${c1x} ${sy}, ${c2x} ${ty}, ${tx} ${ty}`, color, dashed });
        }
        setLines(out);
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll("[data-anchor]").forEach((n) => ro.observe(n));
    measure();
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [devices, connections, palette.signal]);

  const card = (d: Device) => (
    <GearCard key={d.id} device={d} connection={connections[d.id]} selected={selected === d.id} showWays={!proving} palette={palette} onClick={() => onDevice(d.id)} />
  );

  return (
    <div className="grid gap-5 p-4" style={{ background: palette.bg }}>
      <p className="text-sm" style={{ color: palette.muted }}>
        {COPY.diagram.caption}
      </p>
      <div ref={wrap} className="relative grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(210px,250px)_minmax(0,1fr)] sm:gap-x-12">
        <svg className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible sm:block" aria-hidden>
          {lines.map((l) => (
            <g key={l.id}>
              <path d={l.d} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={5} strokeLinecap="round" />
              <path d={l.d} fill="none" stroke={l.color} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={l.dashed ? "2 6" : undefined} />
            </g>
          ))}
        </svg>
        <ul role="group" aria-label={COPY.diagram.gearLeft} className="relative flex flex-col justify-center gap-2 sm:order-none">
          {left.map(card)}
        </ul>
        <div className="relative order-first col-span-2 flex flex-col items-center gap-3 px-7 sm:order-none sm:col-span-1 sm:px-0">
          <MonitorPanel set={set} on={!!connections.monitor} connections={connections} brand={props.brand} palette={palette} />
          <LaptopDrawing
            devices={devices}
            connections={connections}
            hintDevice={hintDevice}
            flash={flash}
            hoveredPort={hoveredPort}
            brand={props.brand}
            palette={palette}
            onPort={onPort}
            onHoverPort={onHoverPort}
          />
        </div>
        <ul role="group" aria-label={COPY.diagram.gearRight} className="relative flex flex-col justify-center gap-2 sm:order-none">
          {right.map(card)}
        </ul>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold" style={{ color: palette.muted }}>
          {COPY.diagram.portMap}
        </p>
        <PortMap
          palette={palette}
          devices={devices}
          connections={connections}
          flash={flash}
          armed={!!selected}
          fits={hintDevice?.fits ?? null}
          selectedId={selected}
          onPort={onPort}
        />
      </div>
    </div>
  );
}

function GearCard({
  device,
  connection,
  selected,
  showWays,
  palette,
  onClick,
}: {
  device: Device;
  connection: string | undefined;
  selected: boolean;
  /** How it can connect ("USB-A or Bluetooth"). Off in the prove-it round. */
  showWays: boolean;
  palette: Palette;
  onClick: () => void;
}) {
  const how = connectionName(connection);
  const vars: Vars = {
    "--edge": selected ? palette.signal : connection ? palette.ok : palette.line,
    "--ring": palette.signal,
    background: selected ? palette.raised : palette.panel,
    color: palette.text,
    boxShadow: selected ? `0 0 0 3px ${palette.signal}33` : undefined,
  };
  return (
    <li>
      <button
        type="button"
        data-anchor={`gear-${device.id}`}
        onClick={onClick}
        aria-pressed={selected}
        className="flex min-h-11 w-full flex-col items-start gap-0.5 rounded-xl border-2 border-[color:var(--edge)] px-3 py-2 text-left text-sm hover:border-[color:var(--ring)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ring)]"
        style={vars}
      >
        <span className="font-semibold leading-tight">{device.label}</span>
        {showWays && (
          <span className="text-xs leading-tight" style={{ color: palette.muted }}>
            {waysOf(device).join(" or ")}
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-xs font-semibold leading-tight" style={{ color: how ? palette.ok : selected ? palette.signal : palette.muted }}>
          {connection === "bluetooth" && <Bluetooth className="h-3.5 w-3.5" aria-hidden />}
          {connection === "wifi" && <Wifi className="h-3.5 w-3.5" aria-hidden />}
          {how && connection !== "bluetooth" && connection !== "wifi" && <Check className="h-3.5 w-3.5" aria-hidden />}
          {how ? COPY.gear.via(how) : selected ? COPY.gear.pickPort : COPY.gear.notYet}
        </span>
      </button>
    </li>
  );
}

/* ----------------------------------------------------------------------------
 * The laptop from above: lid and screen at the back, ports on both sides
 * ------------------------------------------------------------------------- */

function LaptopDrawing({
  devices,
  connections,
  hintDevice,
  flash,
  hoveredPort,
  brand,
  palette,
  onPort,
  onHoverPort,
}: {
  devices: Device[];
  connections: Record<string, string>;
  /** The picked device, once a hint is showing for it: its ports light up. */
  hintDevice: Device | null;
  flash: string | null;
  hoveredPort: string | null;
  brand: BenchViewProps["brand"];
  palette: Palette;
  onPort: (id: string) => void;
  onHoverPort: (id: string | null) => void;
}) {
  const sides = (["left", "right"] as const).map((side) => ({
    side,
    ports: PORTS.filter((p) => p.side === side).sort((a, b) => a.offset - b.offset),
  }));
  return (
    <div className="w-full max-w-[250px]">
      <LaptopScreenPanel devices={devices} connections={connections} brand={brand} palette={palette} />
      {/* Hinge */}
      <div className="mx-auto h-1.5 w-[92%] rounded-b" style={{ background: "#8E949B" }} aria-hidden />
      <div
        data-anchor="laptop-body"
        className="relative mt-0.5 h-[236px] rounded-xl border"
        style={{ background: "linear-gradient(180deg, #C6CACF, #A9AEB5)", borderColor: "#7E848B" }}
      >
        <span className="sr-only">{COPY.diagram.laptop}</span>
        {/* Keyboard and trackpad, drawn faintly */}
        <div className="absolute inset-x-[10%] top-[10%] grid h-[44%] grid-cols-10 gap-[3px] rounded-md p-1.5" style={{ background: "#2A2C30" }} aria-hidden>
          {Array.from({ length: 40 }, (_, i) => (
            <span key={i} className="rounded-[2px]" style={{ background: "#141518" }} />
          ))}
        </div>
        <div className="absolute bottom-[9%] left-1/2 h-[24%] w-[40%] -translate-x-1/2 rounded-md" style={{ background: "#B5B9BF", boxShadow: "inset 0 0 0 1px #8E949B" }} aria-hidden />
        {sides.map(({ side, ports }) =>
          ports.map((p, i) => (
            <PortButton
              key={p.id}
              port={p}
              top={`${((i + 0.5) / ports.length) * 100}%`}
              holder={devices.find((d) => connections[d.id] === p.id) ?? null}
              fits={!!hintDevice && portFits(p, hintDevice.fits, devices, connections, hintDevice.id)}
              armed={!!hintDevice}
              bad={flash === p.id}
              hot={hoveredPort === p.id}
              palette={palette}
              onPort={onPort}
              onHoverPort={onHoverPort}
              side={side}
            />
          ))
        )}
      </div>
    </div>
  );
}

function PortButton({
  port,
  top,
  holder,
  fits,
  armed,
  bad,
  hot,
  side,
  palette,
  onPort,
  onHoverPort,
}: {
  port: Port;
  top: string;
  holder: Device | null;
  fits: boolean;
  armed: boolean;
  bad: boolean;
  hot: boolean;
  side: "left" | "right";
  palette: Palette;
  onPort: (id: string) => void;
  onHoverPort: (id: string | null) => void;
}) {
  const color = bad ? palette.danger : holder ? palette.ok : PORT_COLOR[port.type];
  const edge = bad ? palette.danger : hot || fits ? palette.signal : holder ? palette.ok : palette.line;
  const vars: Vars = {
    top,
    left: side === "left" ? -30 : undefined,
    right: side === "right" ? -30 : undefined,
    "--ring": palette.signal,
    borderColor: edge,
    background: hot ? palette.raised : palette.bg,
    boxShadow: fits ? `0 0 0 2px ${palette.signal}40, 0 0 16px ${palette.signal}66` : undefined,
    opacity: armed && !fits && !bad && !holder ? 0.55 : 1,
  };
  return (
    <button
      type="button"
      data-anchor={`port-${port.id}`}
      onClick={() => onPort(port.id)}
      onMouseEnter={() => onHoverPort(port.id)}
      onMouseLeave={() => onHoverPort(null)}
      onFocus={() => onHoverPort(port.id)}
      onBlur={() => onHoverPort(null)}
      aria-label={`${COPY.ports.aria(PORT_INFO[port.type].name, side, holder ? calledOf(holder) : null)}${fits ? `, ${COPY.ports.fits}` : ""}`}
      className="absolute flex h-12 w-[60px] -translate-y-1/2 flex-col items-center justify-center rounded-lg border-2 transition-[opacity,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ring)] motion-reduce:transition-none"
      style={vars}
    >
      <PortGlyph type={port.type} color={color} size={28} />
      <span className="text-[12px] font-semibold leading-none" style={{ color: palette.text }}>
        {PORT_INFO[port.type].short}
      </span>
    </button>
  );
}

/* ----------------------------------------------------------------------------
 * The two screens, matching what the 3D screens draw
 * ------------------------------------------------------------------------- */

/** Amber for "works, but with a catch" on the stream preview (the same amber as the monitor's standby light). */
const WARN = "#F5A524";

function wallpaper(brand: BenchViewProps["brand"], palette: Palette, shift = 0): React.CSSProperties {
  return {
    background: [
      `radial-gradient(circle at ${(0.25 - shift) * 100}% 30%, ${brand.primary}B0, ${brand.primary}00 60%)`,
      `radial-gradient(circle at ${(0.85 - shift) * 100}% 85%, ${brand.accent}70, ${brand.accent}00 50%)`,
      `linear-gradient(135deg, #0B0D12, ${palette.bg})`,
    ].join(", "),
  };
}

function LaptopScreenPanel({
  devices,
  connections,
  brand,
  palette,
}: {
  devices: Device[];
  connections: Record<string, string>;
  brand: BenchViewProps["brand"];
  palette: Palette;
}) {
  const count = devices.filter((d) => connections[d.id]).length;
  const all = count === devices.length;
  return (
    <div className="rounded-t-lg border-[5px] border-b-[7px]" style={{ borderColor: "#0A0A0B" }}>
      <div
        role="img"
        aria-label={`${COPY.screens.laptop}: ${COPY.screens.count(count, devices.length)} ${all ? COPY.screens.allConnected : COPY.screens.connected}`}
        className="flex aspect-[16/10] flex-col items-center justify-center gap-1 overflow-hidden px-2"
        style={wallpaper(brand, palette)}
      >
        <span className="text-2xl font-bold leading-none tabular-nums text-white">{COPY.screens.count(count, devices.length)}</span>
        <span className="text-[12px] leading-none" style={{ color: "rgba(255,255,255,0.8)" }}>
          {all ? COPY.screens.allConnected : COPY.screens.connected}
        </span>
      </div>
      {/* What the laptop has gained, under the screen at a readable size, with a tick (not just a color) for each. */}
      <ul className="flex flex-wrap justify-center gap-1 px-1 py-1.5" style={{ background: "#0A0A0B" }} aria-hidden>
        {devices.map((d) => {
          const on = !!connections[d.id];
          return (
            <li
              key={d.id}
              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[12px] font-semibold leading-tight"
              style={{ background: on ? palette.ok : "rgba(255,255,255,0.08)", color: on ? "#0B0D12" : "rgba(255,255,255,0.6)" }}
            >
              {on && <Check className="h-3 w-3" aria-hidden />}
              {d.gives}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MonitorPanel({
  set,
  on,
  connections,
  brand,
  palette,
}: {
  set: BenchViewProps["set"];
  on: boolean;
  connections: Record<string, string>;
  brand: BenchViewProps["brand"];
  palette: Palette;
}) {
  const S = COPY.screens;
  // On Wi-Fi the stream still goes out, with a warning: it may drop frames.
  const wired = connections.router === "ethernet";
  const onWifi = connections.router === "wifi";
  const live = !!connections.webcam && !!connections.mic && (wired || onWifi);
  let body: React.ReactNode;
  let summary: string;
  if (!on) {
    summary = S.noSignal;
    body = (
      <div className="flex h-full items-center justify-center" style={{ background: "#050506" }}>
        <span className="rounded px-2 py-1 text-[12px] font-semibold" style={{ background: "#16171A", color: "#8C9099" }}>
          {S.noSignal}
        </span>
      </div>
    );
  } else {
    summary = set === "creator" ? `${S.streamPreview}, ${live ? S.live : S.offline}${onWifi ? `, ${S.wifiRisk}` : ""}` : S.weeklyPlan;
    body = (
      <div className="h-full p-[6%]" style={wallpaper(brand, palette, 0.15)}>
        <div className="flex h-full flex-col overflow-hidden rounded" style={{ background: "rgba(10,12,16,0.9)" }}>
          <div className="flex items-center gap-[3px] border-b px-1.5 py-1" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
              <span key={c} className="h-1 w-1 rounded-full" style={{ background: c }} />
            ))}
            <span className="ml-1 text-[12px] font-semibold leading-none" style={{ color: "rgba(255,255,255,0.85)" }}>
              {set === "creator" ? S.streamPreview : S.weeklyPlan}
            </span>
          </div>
          {set === "creator" ? (
            <div className="flex min-h-0 flex-1 p-1">
              <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-sm" style={{ background: connections.webcam ? "#1C2333" : "#0E0F12" }}>
                {connections.webcam ? (
                  <span className="absolute bottom-0 left-1/2 h-[70%] w-[30%] -translate-x-1/2" aria-hidden>
                    <span className="absolute left-1/2 top-0 h-[42%] w-[46%] -translate-x-1/2 rounded-full" style={{ background: "rgba(255,255,255,0.22)" }} />
                    <span className="absolute bottom-0 left-0 h-[50%] w-full rounded-t-full" style={{ background: "rgba(255,255,255,0.22)" }} />
                  </span>
                ) : (
                  <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.55)" }}>
                    {S.noCamera}
                  </span>
                )}
                <span className="absolute left-1 top-1 rounded-sm px-1 text-[12px] font-bold leading-tight text-white" style={{ background: live ? "#E5243B" : "rgba(255,255,255,0.16)" }}>
                  {live ? S.live : S.offline}
                </span>
              </div>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 grid-cols-5 gap-[3px] p-1">
              {S.days.map((day, i) => (
                <div key={day} className="flex flex-col gap-[2px]">
                  <span className="text-[12px] leading-none" style={{ color: "rgba(255,255,255,0.7)" }}>
                    {day}
                  </span>
                  {[0, 1, 2].map((r) => (
                    <span key={r} className="flex-1 rounded-[2px]" style={{ background: (i + r) % 3 === 0 ? `${brand.primary}CC` : "rgba(255,255,255,0.07)" }} />
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="w-full max-w-[220px]">
      <div className="rounded-md border-[4px]" style={{ borderColor: "#111214" }}>
        <div role="img" aria-label={`${S.monitor}: ${summary}`} className="aspect-video overflow-hidden">
          {body}
        </div>
      </div>
      {/* Stand */}
      <div className="mx-auto h-2 w-3 rounded-b-sm" style={{ background: "#3A3D42" }} aria-hidden />
      <div className="mx-auto h-1 w-14 rounded-sm" style={{ background: "#3A3D42" }} aria-hidden />
      <div className="mt-0.5 flex items-center justify-center gap-1 text-[12px]" style={{ color: on ? palette.ok : palette.muted }}>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: on ? "#FFFFFF" : "#F5A524" }} aria-hidden />
        {S.monitor}
      </div>
      {/* The stream's checklist, under the monitor at a readable size: a tick, a warning sign or a dash, not just a color. */}
      {set === "creator" && on && (
        <ul className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[12px] leading-tight" aria-hidden>
          {(
            [
              [S.camera, !!connections.webcam, false],
              [S.mic, !!connections.mic, false],
              [onWifi ? S.wifiRisk : S.wired, wired, onWifi],
              [S.sound, !!connections.headset, false],
              [S.controller, !!connections.controller, false],
            ] as const
          ).map(([label, ok, warn]) => (
            <li key={label} className="flex items-center gap-1" style={{ color: warn ? WARN : ok ? palette.text : palette.muted }}>
              <span className="w-3 shrink-0 text-center font-bold" style={{ color: warn ? WARN : ok ? palette.ok : palette.muted }}>
                {warn ? "!" : ok ? "✓" : "–"}
              </span>
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
