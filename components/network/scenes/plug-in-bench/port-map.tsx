"use client";

// The laptop's two sides, drawn the way a spec sheet shows them: each port's
// real shape, so members learn to recognize a port by looking at it.

import { Check } from "lucide-react";
import { PORTS, PORT_INFO, calledOf, type Device, type PortType } from "./model";
import type { ScenePalette } from "../theme";
import { COPY } from "./copy";

/**
 * One color per kind of port, following real markings where there are any:
 * USB-A 3.x ports are blue inside, and the PC headphone jack is lime green.
 * USB-C and HDMI have no color, so they get a silver and a violet; Ethernet
 * takes the amber of its link light. All of them read on both stages, and
 * none is the green or red that means "connected" or "wrong".
 */
export const PORT_COLOR: Record<PortType, string> = {
  usbc: "#C9D2DE",
  usba: "#4F8DFF",
  hdmi: "#C9A0FF",
  ethernet: "#F0A848",
  audio: "#A3D65C",
};

/** Can the selected device go in this port right now (it fits, and it's free or already its own)? */
export function portFits(
  port: { id: string; type: PortType },
  fits: readonly PortType[] | null | undefined,
  devices: Device[],
  connections: Record<string, string>,
  selectedId: string | null | undefined
): boolean {
  if (!fits || !fits.includes(port.type)) return false;
  const holder = devices.find((d) => connections[d.id] === port.id);
  return !holder || holder.id === selectedId;
}

export function PortGlyph({ type, color, size = 30 }: { type: PortType; color: string; size?: number }) {
  const stroke = { fill: "none", stroke: color, strokeWidth: 1.6 } as const;
  return (
    <svg width={size} height={size * 0.6} viewBox="0 0 40 24" aria-hidden>
      {type === "usbc" && (
        <>
          <rect x="9" y="7.5" width="22" height="9" rx="4.5" {...stroke} />
          <rect x="13.5" y="11" width="13" height="2" rx="1" fill={color} />
        </>
      )}
      {type === "usba" && (
        <>
          <rect x="6" y="6" width="28" height="12" rx="1" {...stroke} />
          <rect x="8.5" y="8.5" width="23" height="4" fill={color} opacity="0.9" />
        </>
      )}
      {type === "hdmi" && (
        <>
          <path d="M5 6 H35 V13 L31 18 H9 L5 13 Z" {...stroke} strokeLinejoin="round" />
          <rect x="10" y="10" width="20" height="2.5" fill={color} />
        </>
      )}
      {type === "ethernet" && (
        <>
          <path d="M9 3 H31 V17 H24 V21 H16 V17 H9 Z" {...stroke} strokeLinejoin="round" />
          {[13, 16, 19, 22, 25, 28].map((x) => (
            <line key={x} x1={x - 0.5} y1="5" x2={x - 0.5} y2="8.5" stroke={color} strokeWidth="1.2" />
          ))}
        </>
      )}
      {type === "audio" && (
        <>
          <circle cx="20" cy="12" r="6.5" {...stroke} />
          <circle cx="20" cy="12" r="2.6" fill={color} />
        </>
      )}
    </svg>
  );
}

export function PortMap({
  palette,
  devices,
  connections,
  flash,
  hovered,
  armed,
  fits,
  selectedId,
  onPort,
  onHover,
  compact = false,
}: {
  palette: ScenePalette;
  devices: Device[];
  connections: Record<string, string>;
  flash: string | null;
  hovered?: string | null;
  /** A device is picked and waiting for a port. */
  armed: boolean;
  /**
   * The selected device's port types, passed only once a hint is showing (a
   * wrong try, or the Hint button), so the ports it fits can light up. Left
   * out, nothing glows: picking a device doesn't give the answer away.
   */
  fits?: readonly PortType[] | null;
  selectedId?: string | null;
  onPort: (id: string) => void;
  onHover?: (id: string | null) => void;
  compact?: boolean;
}) {
  return (
    // Compact (over the 3D stage): one row that scrolls sideways on a phone,
    // instead of wrapping into a block that hides half the stage.
    <div className={compact ? "flex w-max flex-nowrap items-start gap-x-3" : "flex flex-wrap items-start gap-x-4 gap-y-2"}>
      {(["left", "right"] as const).map((side) => (
        <div key={side} className="shrink-0">
          <p className="mb-1 text-[12px] font-semibold" style={{ color: palette.muted }}>
            {side === "left" ? COPY.ports.left : COPY.ports.right}
          </p>
          <div className="flex gap-1">
            {PORTS.filter((p) => p.side === side).map((p) => {
              const holder = devices.find((d) => connections[d.id] === p.id);
              const bad = flash === p.id;
              const hot = hovered === p.id;
              const color = bad ? palette.danger : holder ? palette.ok : PORT_COLOR[p.type];
              // Once a hint is showing, the ports the picked device fits glow and the rest step back.
              const good = armed && !!fits && portFits(p, fits, devices, connections, selectedId);
              const dim = armed && !!fits && !good && !bad;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPort(p.id)}
                  onMouseEnter={() => onHover?.(p.id)}
                  onMouseLeave={() => onHover?.(null)}
                  onFocus={() => onHover?.(p.id)}
                  onBlur={() => onHover?.(null)}
                  aria-label={`${COPY.ports.aria(PORT_INFO[p.type].name, side, holder ? calledOf(holder) : null)}${good ? `, ${COPY.ports.fits}` : ""}`}
                  className="flex min-h-11 flex-col items-center rounded-lg border px-1.5 py-1 transition-[colors,opacity,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                  style={{
                    width: compact ? 66 : 72,
                    borderColor: bad ? palette.danger : hot || good ? palette.signal : palette.line,
                    background: hot ? palette.raised : "rgba(0,0,0,0.35)",
                    boxShadow: good ? `0 0 0 2px ${palette.signal}40, 0 0 14px ${palette.signal}55` : undefined,
                    opacity: dim ? 0.45 : 1,
                    outlineColor: palette.signal,
                  }}
                >
                  <PortGlyph type={p.type} color={color} size={compact ? 28 : 32} />
                  <span className="mt-0.5 text-[12px] font-semibold leading-tight" style={{ color: palette.text }}>
                    {PORT_INFO[p.type].short}
                  </span>
                  <span
                    className="flex w-full items-center justify-center gap-0.5 truncate text-center text-[12px] leading-tight"
                    style={{ color: holder ? palette.ok : palette.muted }}
                  >
                    {holder && <Check className="h-3 w-3 shrink-0" aria-hidden />}
                    <span className="truncate" style={good && !holder ? { color: palette.signal, fontWeight: 700 } : undefined}>
                      {holder ? holder.label : good ? COPY.ports.fitsHere : COPY.ports.empty}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
