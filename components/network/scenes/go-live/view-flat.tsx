"use client";

// Go Live as a drawn diagram: the stream's path from left to right (sources,
// the scene, the encoder, the connection, the ingest server, the viewers),
// with every setting as a button inside the step it belongs to, so the whole
// lab works from the keyboard. The live meters (upload against bitrate,
// dropped frames, delay, picture) sit on top and stay in view.
//
// Also here: the meters band under the 3D view, and the settings panel the 3D
// view shows beside the stage.

import { useId } from "react";
import { Camera, Gamepad2, Mic, Monitor, Server, Users } from "lucide-react";
import { SceneButton, edgeColor } from "../shared";
import { COPY, mbps, ms, picture, secs } from "./copy";
import { BITRATES, BUFFERS, FRAME_RATES, NEED, RESOLUTIONS, RUN_SECONDS, SOURCES, WOBBLE, uploadOf, type SourceId } from "./model";
import type { GoLiveViewProps } from "./index";

type Palette = GoLiveViewProps["palette"];

/* ----------------------------------------------------------------------------
 * The meters
 * ------------------------------------------------------------------------- */

/** What the viewers see right now, in a word and a mark. */
export function viewerState({ live, dropping, check }: Pick<GoLiveViewProps, "live" | "dropping" | "check">) {
  if (!live) return "off" as const;
  if (dropping) return "stutter" as const;
  return check.clear ? ("smooth" as const) : ("blocky" as const);
}

/**
 * Upload against bitrate as one bar (with the three-quarter line and the
 * part a dip takes away right now), then dropped frames, delay and picture.
 * Fits in a slim band under the 3D view; text is never under 12px.
 */
export function Meters({ settings, net, check: c, live, dropped, dropping, reconnecting, held, dip, palette }: GoLiveViewProps) {
  const M = COPY.meters;
  const scale = Math.max(c.upload, settings.bitrate, 0.1);
  // What the connection carries right now: the dip only shows while live.
  const now = live ? c.carry * (1 - WOBBLE[settings.link] * dip) : c.carry;
  const lostFrom = Math.min(1, now / scale);
  const bitW = Math.min(1, settings.bitrate / scale);
  const quarter = (c.upload * 0.75) / scale;
  const barColor = c.fits ? palette.signal : palette.danger;
  const spare = c.upload - settings.bitrate;
  const hatch = `repeating-linear-gradient(135deg, ${palette.danger}55 0 4px, transparent 4px 8px)`;
  return (
    <div className="grid gap-y-1 sm:gap-y-2">
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-2 whitespace-nowrap text-xs" style={{ color: palette.muted }}>
          <span className="truncate">
            <span className="font-semibold" style={{ color: palette.text }}>
              {M.bitrate}{" "}
            </span>
            <span className="tabular-nums">{M.of(mbps(settings.bitrate), mbps(c.upload))}</span>
            <span className="hidden sm:inline"> {M.upload.toLowerCase()} · {COPY.link[settings.link]}</span>
          </span>
          <span className="tabular-nums font-semibold" style={{ color: spare >= c.upload * 0.25 - 1e-6 ? palette.ok : palette.danger }}>
            {spare >= 0 ? M.free(mbps(spare)) : M.over(mbps(-spare))}
          </span>
        </div>
        <span className="relative mt-1 block h-2.5 overflow-hidden rounded-full" style={{ background: palette.raised }} aria-hidden>
          <span className="absolute inset-y-0 left-0 block rounded-full" style={{ width: `${bitW * 100}%`, background: barColor }} />
          {lostFrom < 1 && (
            <span className="absolute inset-y-0 right-0 block" style={{ left: `${lostFrom * 100}%`, background: hatch }} />
          )}
          <span className="absolute inset-y-0 block w-0.5" style={{ left: `${quarter * 100}%`, background: palette.text, opacity: 0.85 }} />
        </span>
      </div>
      <div className="grid grid-cols-3 gap-x-3 text-xs">
        <span className="min-w-0">
          <span className="block truncate" style={{ color: palette.muted }}>
            {M.dropped}
          </span>
          <span
            className="block truncate font-semibold tabular-nums"
            style={{ color: !live ? palette.muted : dropped > 0 ? palette.danger : palette.ok }}
          >
            {!live ? M.notLive : `${dropped > 0 ? "✕" : "✓"} ${dropped}`}
            {reconnecting && <span className="font-normal">{` · ${M.reconnecting}`}</span>}
            {live && !dropping && dropped === 0 && <span className="font-normal" style={{ color: palette.muted }}>{` · ${M.held(Math.floor(held), RUN_SECONDS)}`}</span>}
          </span>
        </span>
        <span className="min-w-0">
          <span className="block truncate" style={{ color: palette.muted }}>
            {M.delay}
          </span>
          <span className="block truncate font-semibold tabular-nums" style={{ color: c.delayMs > 2000 ? palette.danger : palette.text }}>
            {M.approx(secs(c.delayMs))}
            {settings.protocol === "rtmp" && !c.fits ? ` · ${M.backedUp}` : ""}
          </span>
        </span>
        <span className="min-w-0">
          <span className="block truncate" style={{ color: palette.muted }}>
            {M.picture}
          </span>
          <span className="block truncate font-semibold" style={{ color: c.clear ? palette.ok : palette.danger }}>
            {c.clear ? `✓ ${M.clear}` : `✕ ${M.blocky}`}
            <span className="font-normal" style={{ color: palette.muted }}>{` · ${picture(settings.res, settings.fps)}`}</span>
          </span>
        </span>
      </div>
      {net.loss > 0 && (
        <p className="truncate text-xs font-semibold" style={{ color: palette.danger }}>
          {M.lost(Math.round(net.loss * 100))}
        </p>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Settings, as groups of buttons
 * ------------------------------------------------------------------------- */

function Group({
  title,
  note,
  pointed,
  palette,
  children,
}: {
  title: string;
  note?: string | null;
  pointed?: boolean;
  palette: Palette;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="rounded-lg border p-2"
      style={{ borderColor: pointed ? palette.signal : "transparent", borderWidth: pointed ? 2 : 1 }}
    >
      <p id={id} className="mb-1.5 text-[13px] font-semibold" style={{ color: palette.text }}>
        {title}
        {note && (
          <span className="ml-1.5 text-xs font-semibold" style={{ color: palette.signal }}>
            ({note})
          </span>
        )}
      </p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Option({
  palette,
  on,
  disabled,
  onClick,
  children,
  label,
}: {
  palette: Palette;
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <SceneButton palette={palette} active={on} aria-pressed={on} disabled={disabled} onClick={onClick} aria-label={label}>
      {children}
    </SceneButton>
  );
}

export function PictureControls(p: GoLiveViewProps) {
  const { settings, palette, locks, pointAt, onSet } = p;
  const P = COPY.panel;
  return (
    <>
      <Group title={P.picture} note={locks.picture} pointed={pointAt === "picture"} palette={palette}>
        {RESOLUTIONS.map((r) => (
          <Option key={r} palette={palette} on={settings.res === r} disabled={!!locks.picture} onClick={() => onSet({ res: r })}>
            {r}
          </Option>
        ))}
      </Group>
      <Group title={P.frameRate} pointed={pointAt === "picture"} palette={palette}>
        {FRAME_RATES.map((f) => (
          <Option key={f} palette={palette} on={settings.fps === f} disabled={!!locks.picture} onClick={() => onSet({ fps: f })}>
            {P.fps(f)}
          </Option>
        ))}
      </Group>
    </>
  );
}

export function BitrateControls(p: GoLiveViewProps) {
  const { settings, palette, locks, pointAt, onSet } = p;
  return (
    <Group title={COPY.panel.bitrate} pointed={pointAt === "bitrate"} palette={palette}>
      {BITRATES.map((b) => (
        <Option key={b} palette={palette} on={settings.bitrate === b} disabled={!!locks.settings} onClick={() => onSet({ bitrate: b })}>
          <span className="tabular-nums">{mbps(b)}</span>
        </Option>
      ))}
    </Group>
  );
}

export function LinkControls(p: GoLiveViewProps) {
  const { settings, net, palette, locks, pointAt, onSet } = p;
  return (
    <Group title={COPY.panel.connection} pointed={pointAt === "cable"} palette={palette}>
      {(["wifi", "cable"] as const).map((l) => {
        const none = l === "cable" && net.cable === null;
        return (
          <Option
            key={l}
            palette={palette}
            on={settings.link === l}
            disabled={!!locks.settings || none}
            onClick={() => onSet({ link: l })}
          >
            {COPY.link[l]}
            <span className="font-normal tabular-nums opacity-80">{none ? ` · ${COPY.locked.noCable}` : ` · ${mbps(uploadOf(l, net))}`}</span>
          </Option>
        );
      })}
    </Group>
  );
}

export function ProtocolControls(p: GoLiveViewProps) {
  const { settings, palette, locks, pointAt, onSet } = p;
  return (
    <>
      <Group title={COPY.panel.protocol} note={locks.server} pointed={pointAt === "protocol"} palette={palette}>
        {(["rtmp", "srt"] as const).map((x) => (
          <Option key={x} palette={palette} on={settings.protocol === x} disabled={!!locks.server} onClick={() => onSet({ protocol: x })}>
            {COPY.protocol[x]}
          </Option>
        ))}
      </Group>
      <Group title={COPY.panel.buffer} note={locks.server ? null : locks.buffer} pointed={pointAt === "buffer"} palette={palette}>
        {BUFFERS.map((b) => (
          <Option
            key={b}
            palette={palette}
            on={settings.protocol === "srt" && settings.buffer === b}
            disabled={!!locks.settings || !!locks.buffer}
            onClick={() => onSet({ buffer: b })}
          >
            <span className="tabular-nums">{ms(b)}</span>
          </Option>
        ))}
      </Group>
    </>
  );
}

/** The 3D view's panel: every setting, then what a clear picture needs. */
export function SettingsPanel(p: GoLiveViewProps) {
  const { palette } = p;
  return (
    <div className="space-y-1">
      <p className="text-sm font-semibold" style={{ color: palette.muted }}>
        {COPY.panel.settings}
      </p>
      <PictureControls {...p} />
      <BitrateControls {...p} />
      <LinkControls {...p} />
      <ProtocolControls {...p} />
      <NeedTable palette={palette} />
      <p className="pt-1 text-xs leading-snug" style={{ color: palette.muted }}>
        {COPY.panel.protocolNote} {COPY.panel.bufferNote} {COPY.panel.disclaimer}
      </p>
    </div>
  );
}

function NeedTable({ palette }: { palette: Palette }) {
  return (
    <div className="pt-2">
      <p className="mb-1 text-[13px] font-semibold" style={{ color: palette.text }}>
        {COPY.panel.needTitle}
      </p>
      <table className="w-full text-xs tabular-nums" style={{ color: palette.muted }}>
        <tbody>
          {RESOLUTIONS.map((r) => (
            <tr key={r} className="border-t" style={{ borderColor: palette.line }}>
              <th scope="row" className="py-1 pr-2 text-left font-semibold" style={{ color: palette.text }}>
                {r}
              </th>
              {FRAME_RATES.map((f) => (
                <td key={f} className="py-1 pr-2">
                  {COPY.panel.fps(f)}: {mbps(NEED[r][f])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * The diagram
 * ------------------------------------------------------------------------- */

const SOURCE_ICON: Record<SourceId, typeof Camera> = { game: Gamepad2, camera: Camera, mic: Mic };

function Step({
  n,
  title,
  palette,
  children,
  tone,
}: {
  n: number;
  title: string;
  palette: Palette;
  children: React.ReactNode;
  /** The step's state, shown as a border color and a word inside it. */
  tone?: "ok" | "bad" | null;
}) {
  return (
    <section
      className="rounded-xl border p-3"
      style={{ borderColor: tone === "bad" ? palette.danger : tone === "ok" ? palette.ok : palette.line, background: palette.panel }}
      aria-label={title}
    >
      <p className="mb-2 flex items-center gap-2 text-sm font-bold" style={{ color: palette.text }}>
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums"
          style={{ background: palette.raised, color: palette.signal }}
          aria-hidden
        >
          {n}
        </span>
        {title}
      </p>
      {children}
    </section>
  );
}

/** A small drawn picture of the scene: the game big, the camera in a corner, the mic level. */
function SceneSketch({ palette, clear }: { palette: Palette; clear: boolean }) {
  return (
    <svg viewBox="0 0 160 90" className="h-auto w-full max-w-[220px]" aria-hidden>
      <rect x={0} y={0} width={160} height={90} rx={6} fill={palette.bg} stroke={palette.line} />
      {/* The game: a track in perspective */}
      <path d="M50 86 L74 28 L86 28 L110 86 Z" fill={palette.raised} />
      <path d="M80 30 L80 40 M80 50 L80 62 M80 72 L80 86" stroke={palette.text} strokeWidth={2} strokeDasharray={clear ? undefined : "1 3"} />
      <rect x={66} y={60} width={12} height={8} rx={2} fill={palette.signal} />
      <rect x={86} y={48} width={9} height={6} rx={2} fill={palette.ok} />
      {/* The camera, in the corner */}
      <rect x={114} y={8} width={38} height={26} rx={3} fill={palette.panel} stroke={palette.muted} />
      <circle cx={133} cy={18} r={5} fill={palette.muted} />
      <path d="M124 34 Q133 24 142 34" fill={palette.muted} />
      {/* The mic level */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={8 + i * 6} y={76 - i * 3} width={4} height={6 + i * 3} rx={1} fill={i < 4 ? palette.ok : palette.line} />
      ))}
    </svg>
  );
}

export function GoLiveFlat(p: GoLiveViewProps) {
  const { settings, net, check: c, live, dropped, reconnecting, palette, onSource, onViewers, challenge } = p;
  const D = COPY.diagram;
  const state = viewerState(p);
  const sending = live && c.fits;
  // The flow along the top: each hop says how it's doing in words, not only color.
  const hops = [D.sources, D.scene, D.encoder, D.connection, D.server, D.viewers];
  const hopBad = (i: number) => live && ((i === 3 && !c.fits) || (i === 4 && (!c.recovers || c.rtmpStuck)) || (i === 5 && state === "stutter"));
  return (
    // Room at the bottom for the stage's bar and verdicts, which sit over it.
    <div className="grid gap-3 p-3 pb-28 sm:p-4 sm:pb-28" style={{ background: palette.bg }}>
      {/* While a challenge round runs, its clock sits top-right of the stage: start below it. */}
      {challenge && <div className="h-20" aria-hidden />}
      <div className="sticky top-0 z-10 -mx-3 border-b px-3 py-2 sm:-mx-4 sm:px-4" style={{ background: palette.panel, borderColor: palette.line }}>
        <Meters {...p} />
      </div>
      <p className="text-[13px] leading-snug" style={{ color: palette.muted }}>
        {D.hint}
      </p>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs font-semibold" aria-label={COPY.title}>
        {hops.map((h, i) => (
          <li key={h} className="flex items-center gap-1">
            <span
              className="rounded px-1.5 py-0.5"
              style={{
                background: palette.raised,
                color: hopBad(i) ? palette.danger : sending ? palette.signal : palette.muted,
              }}
            >
              {hopBad(i) ? "✕ " : ""}
              {h}
            </span>
            {i < hops.length - 1 && (
              <span aria-hidden style={{ color: sending ? palette.signal : edgeColor(palette) }}>
                →
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className="grid gap-3 sm:grid-cols-2">
        <Step n={1} title={D.sources} palette={palette}>
          <div className="flex flex-wrap gap-1.5">
            {SOURCES.map((s) => {
              const Icon = SOURCE_ICON[s];
              return (
                <SceneButton key={s} palette={palette} onClick={() => onSource(s)} aria-label={D.sourceAria(D.sourceNames[s])}>
                  <Icon className="h-4 w-4" aria-hidden />
                  {D.sourceNames[s]}
                </SceneButton>
              );
            })}
          </div>
        </Step>

        <Step n={2} title={D.scene} palette={palette}>
          <p className="mb-1.5 text-xs" style={{ color: palette.muted }}>
            {D.sceneBody}
          </p>
          <SceneSketch palette={palette} clear={c.clear} />
        </Step>

        <Step n={3} title={D.encoder} palette={palette} tone={live ? (c.clear ? "ok" : "bad") : null}>
          <div className="space-y-1">
            <PictureControls {...p} />
            <BitrateControls {...p} />
          </div>
        </Step>

        <Step n={4} title={D.connection} palette={palette} tone={live ? (c.fits ? "ok" : "bad") : null}>
          <LinkControls {...p} />
          <p className="mt-1.5 text-xs leading-snug" style={{ color: palette.muted }}>
            {net.crowd > 0 ? D.venue(mbps(net.line), mbps(net.crowd)) : D.venueQuiet(mbps(net.line))}
          </p>
          <p className="mt-1 text-xs font-semibold" style={{ color: net.loss > 0 ? palette.danger : palette.muted }}>
            {net.loss > 0 ? COPY.meters.lost(Math.round(net.loss * 100)) : COPY.meters.noLoss}
          </p>
        </Step>

        <Step n={5} title={D.server} palette={palette} tone={live ? (c.recovers && !c.rtmpStuck ? "ok" : "bad") : null}>
          <div className="mb-1.5 flex items-center gap-2 text-xs" style={{ color: palette.muted }}>
            <Server className="h-4 w-4" aria-hidden />
            <span className="tabular-nums">
              {COPY.challenge.rtt(net.rtt)} · {COPY.meters.delay} {COPY.meters.approx(secs(c.delayMs))}
            </span>
          </div>
          <div className="space-y-1">
            <ProtocolControls {...p} />
          </div>
          <p className="mt-1.5 text-xs leading-snug" style={{ color: palette.muted }}>
            {COPY.panel.protocolNote}
          </p>
        </Step>

        <Step n={6} title={D.viewers} palette={palette} tone={state === "off" ? null : state === "smooth" ? "ok" : "bad"}>
          <button
            type="button"
            onClick={onViewers}
            aria-label={`${D.viewersAria}: ${D.viewersState[state]}`}
            className="flex w-full min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ borderColor: edgeColor(palette), outlineColor: palette.signal }}
          >
            <ViewerScreens palette={palette} state={state} />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: palette.text }}>
                <Users className="h-4 w-4" aria-hidden />
                {reconnecting ? COPY.meters.reconnecting : D.viewersState[state]}
              </span>
              <span
                className="block text-xs font-semibold tabular-nums"
                style={{ color: state === "off" ? palette.muted : dropped > 0 ? palette.danger : palette.ok }}
              >
                {state === "off" ? COPY.meters.notLive : `${dropped > 0 ? "✕" : "✓"} ${COPY.meters.dropped}: ${dropped}`}
              </span>
            </span>
          </button>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs" style={{ color: palette.muted }}>
            <Monitor className="h-3.5 w-3.5" aria-hidden />
            {picture(settings.res, settings.fps)} · {mbps(settings.bitrate)} · {COPY.protocol[settings.protocol]}
          </p>
        </Step>
      </div>

      <div className="rounded-xl border p-3" style={{ borderColor: palette.line }}>
        <NeedTable palette={palette} />
        <p className="pt-1 text-xs leading-snug" style={{ color: palette.muted }}>
          {COPY.panel.bufferNote} {COPY.panel.disclaimer}
        </p>
      </div>
    </div>
  );
}

/** Six little screens: lit and steady, crossed out when frames drop, coarse when the picture is blocky. */
function ViewerScreens({ palette, state }: { palette: Palette; state: ReturnType<typeof viewerState> }) {
  const fill = state === "off" ? palette.raised : state === "stutter" ? palette.danger : palette.signal;
  return (
    <svg viewBox="0 0 72 40" width={72} height={40} aria-hidden className="shrink-0">
      {[0, 1, 2].map((col) =>
        [0, 1].map((row) => {
          const x = 2 + col * 24;
          const y = 2 + row * 20;
          return (
            <g key={`${col}${row}`}>
              <rect x={x} y={y} width={20} height={16} rx={2} fill={palette.bg} stroke={fill} strokeWidth={1.5} />
              {state === "smooth" && <rect x={x + 3} y={y + 3} width={14} height={10} rx={1} fill={fill} opacity={0.6} />}
              {state === "blocky" &&
                [0, 1, 2].map((k) => <rect key={k} x={x + 3 + k * 5} y={y + 3 + (k % 2) * 5} width={5} height={5} fill={fill} opacity={0.7} />)}
              {state === "stutter" && <path d={`M${x + 5} ${y + 4} L${x + 15} ${y + 12} M${x + 15} ${y + 4} L${x + 5} ${y + 12}`} stroke={fill} strokeWidth={2} />}
            </g>
          );
        })
      )}
    </svg>
  );
}
