"use client";

// The speed lab as a drawn diagram: the internet, the two lanes of your line
// (each filling with the share every activity gets), the router with its
// delay reading, and the household's devices below it. The devices are the
// buttons that start and stop each activity, and each lane is a button that
// switches plans, so everything the 3D view does works from the keyboard.
// (The router's traffic priority is switched in the side panel, in both views.)

import { useMemo } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { laneColors } from "./color";
import { COPY } from "./copy";
import { ACTIVITIES, CONGESTED_PING, mbps, needsText, nextPlan, pingText, type Activity } from "./model";
import type { SpeedViewProps } from "./index";

type Lane = "down" | "up";

/**
 * Download and upload, each as a bar split by what's using it, with the delay
 * under them. Sits in a band along the bottom of the 3D view: side by side on
 * a wide stage, stacked on a phone.
 */
export function Meters({ plan, active, result, palette }: SpeedViewProps) {
  const colors = useMemo(() => laneColors(palette), [palette]);
  const lanes = [
    { key: "down" as const, label: COPY.meters.download, cap: plan.down, used: result.usedDown },
    { key: "up" as const, label: COPY.meters.upload, cap: plan.up, used: result.usedUp },
  ];
  return (
    <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
      {lanes.map((lane) => (
        <div key={lane.key} className="min-w-0">
          <div className="flex items-baseline justify-between gap-2 text-xs" style={{ color: palette.muted }}>
            <span className="font-semibold" style={{ color: colors[lane.key] }}>
              {lane.label}
            </span>
            <span className="tabular-nums" style={result.full[lane.key] ? { color: palette.danger } : undefined}>
              {COPY.meters.inUse(mbps(lane.used), mbps(lane.cap))}
            </span>
          </div>
          <ShareBar lane={lane.key} cap={lane.cap} active={active} result={result} palette={palette} height={10} />
        </div>
      ))}
      {/* Always one line, so the band (and the scene above it) never changes height. */}
      <p className="flex min-w-0 gap-x-3 overflow-hidden whitespace-nowrap text-xs sm:col-span-2">
        <span className="tabular-nums" style={{ color: result.congested ? palette.danger : palette.muted }}>
          {COPY.meters.ping(result.pingMs)}
        </span>
        {result.congested && <span style={{ color: palette.danger }}>{COPY.meters.waiting}</span>}
        {result.priority && <span style={{ color: palette.ok }}>{COPY.meters.priority}</span>}
      </p>
    </div>
  );
}

/** One lane's bar, split by how much each running activity gets. */
function ShareBar({
  lane,
  cap,
  active,
  result,
  palette,
  height,
}: {
  lane: Lane;
  cap: number;
  active: SpeedViewProps["active"];
  result: SpeedViewProps["result"];
  palette: SpeedViewProps["palette"];
  height: number;
}) {
  return (
    <span className="mt-1 flex overflow-hidden rounded-full" style={{ background: palette.raised, height }} aria-hidden>
      {ACTIVITIES.filter((a) => active.includes(a.id)).map((a) => {
        const v = result.outcomes[a.id]?.[lane] ?? 0;
        if (!v) return null;
        return <span key={a.id} className="block h-full" style={{ width: `${(v / cap) * 100}%`, background: a.color }} />;
      })}
    </span>
  );
}

/* ----------------------------------------------------------------------------
 * Small drawn icons, so the diagram reads as a picture
 * ------------------------------------------------------------------------- */

function Icon({ kind, color, size = 28 }: { kind: Activity["device"] | "globe" | "router"; color: string; size?: number }) {
  const common = { fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  let body: React.ReactNode = null;
  switch (kind) {
    case "globe":
      body = (
        <>
          <circle cx={12} cy={12} r={9} {...common} />
          <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" {...common} />
        </>
      );
      break;
    case "router":
      body = (
        <>
          <rect x={3} y={13} width={18} height={6} rx={2} {...common} />
          <path d="M7 13V7M17 13V7M12 13V5" {...common} />
          <path d="M7 16h.01M10 16h.01M13 16h.01" {...common} strokeWidth={2.2} />
        </>
      );
      break;
    case "console":
      body = (
        <>
          <rect x={8} y={2.5} width={8} height={16} rx={2} {...common} />
          <path d="M12 4.5v12M7 21.5h10" {...common} />
        </>
      );
      break;
    case "phone":
      body = (
        <>
          <rect x={7} y={2.5} width={10} height={17} rx={2} {...common} />
          <rect x={9} y={5.5} width={6} height={6} rx={0.5} {...common} />
          <path d="M9 15h6M5 21.5h14" {...common} />
        </>
      );
      break;
    case "camera":
      body = (
        <>
          <circle cx={12} cy={7} r={5} {...common} />
          <rect x={9.5} y={5} width={5} height={4} rx={0.8} {...common} />
          <path d="M12 12v4M12 16l-4 6M12 16l4 6M12 16v6" {...common} />
        </>
      );
      break;
    case "tv":
      body = (
        <>
          <rect x={2.5} y={4} width={19} height={12} rx={1.2} {...common} />
          <path d="M12 16v3M8 21h8" {...common} />
        </>
      );
      break;
    case "laptop":
      body = (
        <>
          <rect x={4.5} y={4.5} width={15} height={10} rx={1} {...common} />
          <path d="M12 4.5v10M4.5 9.5h15M2 18.5h20" {...common} />
        </>
      );
      break;
    case "headset":
      body = (
        <>
          <path d="M5 14v-2a7 7 0 0 1 14 0v2" {...common} />
          <rect x={3.5} y={13} width={4} height={7} rx={1.5} {...common} />
          <rect x={16.5} y={13} width={4} height={7} rx={1.5} {...common} />
          <path d="M5.5 20c0 1.2 1.5 1.8 4 1.8" {...common} />
        </>
      );
      break;
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="shrink-0">
      {body}
    </svg>
  );
}

/* ----------------------------------------------------------------------------
 * The diagram
 * ------------------------------------------------------------------------- */

export function SpeedFlat(props: SpeedViewProps) {
  const { plan, active, result, palette, onToggle, onCyclePlan } = props;
  const colors = useMemo(() => laneColors(palette), [palette]);
  const full = result.full;
  const next = nextPlan(plan.id);
  const squeezed = ACTIVITIES.filter((a) => result.outcomes[a.id] && !result.outcomes[a.id].ok);
  const pingFrac = Math.min(1, result.pingMs / (CONGESTED_PING * 1.12));
  const pingColor = result.congested ? palette.danger : palette.ok;

  const laneButton = (dir: Lane) => {
    const cap = dir === "down" ? plan.down : plan.up;
    const used = dir === "down" ? result.usedDown : result.usedUp;
    const name = dir === "down" ? COPY.meters.download : COPY.meters.upload;
    // Thicker for a bigger plan, as in 3D.
    const thickness = Math.round(8 + 5 * Math.log10(cap));
    const Arrow = dir === "down" ? ArrowRight : ArrowLeft;
    return (
      <button
        type="button"
        onClick={onCyclePlan}
        aria-label={COPY.diagram.lane(name, mbps(cap), mbps(used), next.name)}
        className="block w-full rounded-lg border px-2.5 py-1.5 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ borderColor: full[dir] ? palette.danger : palette.line, outlineColor: colors[dir] }}
      >
        <span className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1 font-semibold" style={{ color: colors[dir] }}>
            {dir === "up" && <Arrow className="h-3.5 w-3.5" aria-hidden />}
            {name} {mbps(cap)}
            {dir === "down" && <Arrow className="h-3.5 w-3.5" aria-hidden />}
          </span>
          <span className="tabular-nums" style={{ color: palette.muted }}>
            {COPY.meters.inUse(mbps(used), mbps(cap))}
          </span>
        </span>
        <span className="relative block">
          <ShareBar lane={dir} cap={cap} active={active} result={result} palette={palette} height={thickness} />
          <span
            className="pointer-events-none absolute inset-0 mt-1 rounded-full border"
            style={{ borderColor: colors[dir], opacity: 0.6 }}
            aria-hidden
          />
        </span>
      </button>
    );
  };

  return (
    <div className="grid gap-4 p-4" style={{ background: palette.bg }}>
      <p className="text-xs" style={{ color: palette.muted }}>
        {COPY.diagram.hint}
      </p>

      {/* The line: internet on the left, two lanes, the router on the right */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
        <div className="col-start-1 row-span-2 row-start-1 flex flex-col items-center gap-1 text-center">
          <Icon kind="globe" color={palette.signal} size={36} />
          <span className="text-[11px] font-semibold leading-tight" style={{ color: palette.text }}>
            {COPY.diagram.internet}
          </span>
        </div>
        <div className="col-start-2 row-start-1">{laneButton("down")}</div>
        <div className="col-start-2 row-start-2">{laneButton("up")}</div>
        <div
          className="col-start-3 row-span-2 row-start-1 flex w-[104px] flex-col items-center gap-1 rounded-lg border px-2 py-2 text-center"
          style={{ borderColor: result.congested ? palette.danger : palette.line }}
        >
          <Icon kind="router" color={palette.text} size={32} />
          <span className="text-[11px] font-semibold leading-tight" style={{ color: palette.text }}>
            {COPY.diagram.router}
          </span>
          <span className="text-xs font-semibold tabular-nums" style={{ color: pingColor }}>
            {COPY.diagram.delay(result.pingMs)}
          </span>
          <span className="block h-1.5 w-full overflow-hidden rounded-full" style={{ background: palette.raised }} aria-hidden>
            <span className="block h-full rounded-full" style={{ width: `${pingFrac * 100}%`, background: pingColor }} />
          </span>
          <span className="text-[10px] leading-tight" style={{ color: palette.muted }}>
            {result.congested ? COPY.diagram.delayHigh : result.priority ? COPY.diagram.delayPriority : COPY.diagram.delayLow}
          </span>
          {result.priority && (
            <span className="text-[10px] font-semibold leading-tight" style={{ color: palette.ok }}>
              {COPY.scene3d.priority}
            </span>
          )}
        </div>
      </div>

      {/* From the router out to everything at home */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-[11px]" style={{ color: palette.muted }}>
          <span className="h-px flex-1" style={{ background: palette.line }} aria-hidden />
          {COPY.diagram.sharedBy}
          <span className="h-px flex-1" style={{ background: palette.line }} aria-hidden />
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ACTIVITIES.map((a) => {
            const on = active.includes(a.id);
            const o = result.outcomes[a.id];
            const stateColor = !o ? palette.muted : o.ok ? palette.ok : palette.danger;
            const state = o ? o.status : COPY.status.off;
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => onToggle(a.id)}
                  aria-pressed={on}
                  aria-label={COPY.diagram.device(a.short, state, needsText(a), pingText(a))}
                  className="flex h-full w-full flex-col gap-1 rounded-lg border px-2.5 py-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    borderColor: on ? (o?.ok === false ? palette.danger : a.color) : palette.line,
                    background: on ? palette.raised : "transparent",
                    outlineColor: palette.signal,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Icon kind={a.device} color={on ? a.color : palette.muted} />
                    <span className="min-w-0 text-[13px] font-semibold leading-tight" style={{ color: palette.text }}>
                      {a.short}
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold leading-snug" style={{ color: stateColor }}>
                    {state}
                  </span>
                  {on && o && (
                    <span className="flex flex-col gap-0.5" aria-hidden>
                      {(["down", "up"] as const)
                        .filter((d) => (d === "down" ? a.down : a.up) > 0)
                        .map((d) => (
                          <span key={d} className="flex items-center gap-1.5 text-[10px] tabular-nums" style={{ color: palette.muted }}>
                            <span className="w-3 font-semibold" style={{ color: colors[d] }}>
                              {d === "down" ? "↓" : "↑"}
                            </span>
                            {mbps(o[d])}
                          </span>
                        ))}
                    </span>
                  )}
                  <span className="text-[10.5px] leading-snug" style={{ color: palette.muted }}>
                    {needsText(a)}. {pingText(a)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="text-sm" role="status" style={{ color: palette.muted }}>
        {squeezed.length ? (
          <>
            <span className="font-semibold" style={{ color: palette.text }}>
              {COPY.diagram.squeezedTitle}:{" "}
            </span>
            <span style={{ color: palette.danger }}>{squeezed.map((a) => a.short).join(", ")}</span>
          </>
        ) : (
          COPY.diagram.squeezedNone
        )}
      </p>
    </div>
  );
}
