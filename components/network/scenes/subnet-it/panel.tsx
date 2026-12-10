"use client";

// The side panel's pieces: the picked device's settings (an address editor
// for a rig, the guest Wi-Fi's choice of network), and the last ping's output.
// Plain buttons and inputs, so they work the same in both views, with a
// mouse, a finger, a keyboard or a screen reader.

import { Check, Minus, Plus, X } from "lucide-react";
import { PanelText, SceneButton } from "../shared";
import type { ScenePalette } from "../theme";
import { COPY, nameOf } from "./copy";
import {
  DEVICES,
  GUEST_MODES,
  LAN_NET,
  PREFIX,
  type DeviceId,
  type GuestMode,
  type Lan,
  type Network,
  type NodeId,
  type RigSetting,
} from "./model";
import { deviceStatus, type PingShown } from "./view-flat";

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const TAP = "[@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11";

/** An address split into its two parts, with the part names under them: the mask, made visible. */
export function AddressParts({ palette, net, host, onLan }: { palette: ScenePalette; net: number; host: number; onLan: boolean }) {
  return (
    <div className="inline-grid grid-cols-[auto_auto] gap-x-0.5 tabular-nums" style={{ fontFamily: MONO }}>
      <span className="text-[22px] font-bold leading-tight" style={{ color: onLan ? palette.signal : palette.danger }}>
        {`${PREFIX}.${net}`}
      </span>
      <span className="text-[22px] font-bold leading-tight" style={{ color: palette.text }}>
        {`.${host}`}
      </span>
      <span className="border-t pt-0.5 text-center text-[12px] font-semibold" style={{ borderColor: onLan ? palette.signal : palette.danger, color: palette.muted }}>
        {COPY.parts.network}
      </span>
      <span className="border-t pt-0.5 text-center text-[12px] font-semibold" style={{ borderColor: palette.text, color: palette.muted }}>
        {COPY.parts.device}
      </span>
    </div>
  );
}

/** One number of an address, with a step down and a step up. Typing works too. */
function Octet({
  palette,
  value,
  label,
  onChange,
  disabled,
}: {
  palette: ScenePalette;
  value: number;
  label: string;
  onChange: (n: number) => void;
  disabled: boolean;
}) {
  const step = "inline-flex h-9 w-9 items-center justify-center rounded-lg border disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
  const style = { borderColor: palette.line, color: palette.text, outlineColor: palette.signal };
  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        className={`${step} ${TAP}`}
        style={style}
        aria-label={COPY.panel.minus(label)}
        disabled={disabled || value <= 0}
        onClick={() => onChange(Math.max(0, Math.min(255, value - 1)))}
      >
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={String(value)}
        disabled={disabled}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
          onChange(digits === "" ? 0 : Number(digits));
        }}
        onFocus={(e) => e.target.select()}
        className={`h-9 w-14 rounded-lg border text-center text-[17px] font-bold tabular-nums ${TAP}`}
        style={{ background: palette.bg, borderColor: palette.line, color: palette.text, fontFamily: MONO }}
      />
      <button
        type="button"
        className={`${step} ${TAP}`}
        style={style}
        aria-label={COPY.panel.plus(label)}
        disabled={disabled || value >= 255}
        onClick={() => onChange(Math.max(0, Math.min(255, value + 1)))}
      >
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </span>
  );
}

const same = (a: RigSetting, b: RigSetting) => a.mode === b.mode && (a.mode === "auto" || (a.net === b.net && a.host === b.host));

/** The state line under a device's name: an icon and words, never color alone. */
function StatusLine({ palette, id, net, lan }: { palette: ScenePalette; id: NodeId; net: Network; lan: Lan }) {
  const s = deviceStatus(id, net, lan);
  const color = s.tone === "ok" ? palette.ok : s.tone === "danger" ? palette.danger : palette.muted;
  return (
    <p className="flex items-center gap-1.5 text-sm font-semibold" style={{ color }}>
      {s.tone === "ok" ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : s.tone === "danger" ? <X className="h-4 w-4" strokeWidth={3} aria-hidden /> : null}
      {s.long}
    </p>
  );
}

/** The picked thing's card: what it is, its address, and what can be changed on it. */
export function NodeCard({
  palette,
  node,
  net,
  lan,
  draft,
  onDraft,
  onSave,
  guestDraft,
  onGuestDraft,
  onGuestApply,
  locked,
}: {
  palette: ScenePalette;
  node: NodeId;
  net: Network;
  lan: Lan;
  /** The rig's setting as being edited, or null when untouched. */
  draft: RigSetting | null;
  onDraft: (s: RigSetting) => void;
  onSave: (s: RigSetting) => void;
  guestDraft: GuestMode | null;
  onGuestDraft: (m: GuestMode) => void;
  onGuestApply: (m: GuestMode) => void;
  /** The challenge hasn't started: look, don't touch. */
  locked: boolean;
}) {
  const P = COPY.panel;
  if (node === "switch") {
    return (
      <PanelText palette={palette} title={nameOf(node)}>
        <p>{P.switchBody}</p>
      </PanelText>
    );
  }
  if (node === "router") {
    return (
      <PanelText palette={palette} title={nameOf(node)}>
        <AddressParts palette={palette} net={LAN_NET} host={1} onLan />
        <p>{P.routerBody}</p>
        <p className="text-sm">{COPY.parts.mask}</p>
      </PanelText>
    );
  }
  if (node === "phone") {
    const r = net.phone;
    return (
      <PanelText palette={palette} title={nameOf(node)}>
        <AddressParts palette={palette} net={r.net} host={r.host} onLan={r.net === LAN_NET} />
        <StatusLine palette={palette} id={node} net={net} lan={lan} />
        <p>{P.phoneBody}</p>
      </PanelText>
    );
  }
  if (node === "wifi") {
    const picked = guestDraft ?? lan.guest;
    return (
      <div className="space-y-2.5">
        <PanelText palette={palette} title={P.wifiTitle}>
          <StatusLine palette={palette} id={node} net={net} lan={lan} />
          <p>{P.wifiBody}</p>
        </PanelText>
        <div role="radiogroup" aria-label={P.wifiTitle} className="flex flex-col items-stretch gap-1.5">
          {GUEST_MODES.map((m) => (
            <SceneButton
              key={m}
              palette={palette}
              role="radio"
              aria-checked={picked === m}
              active={picked === m}
              disabled={locked}
              onClick={() => onGuestDraft(m)}
              className="justify-start text-left"
            >
              {lan.guest === m && <Check className="h-4 w-4 shrink-0" aria-hidden />}
              {COPY.guest[m]}
            </SceneButton>
          ))}
        </div>
        <SceneButton
          palette={palette}
          tone="primary"
          disabled={locked || picked === lan.guest}
          lockedReason={locked ? P.locked : picked === lan.guest ? P.applyLocked : null}
          onClick={() => onGuestApply(picked)}
        >
          {P.apply}
        </SceneButton>
      </div>
    );
  }

  // A rig: its address, and the editor.
  const current = lan.rigs[node];
  const editing = draft ?? current;
  const r = net[node];
  const changed = !same(editing, current);
  const setMode = (mode: RigSetting["mode"]) =>
    onDraft(mode === "auto" ? { ...editing, mode } : { mode, net: r.net, host: r.host });
  return (
    <div className="space-y-3">
      <PanelText palette={palette} title={nameOf(node)}>
        <AddressParts palette={palette} net={r.net} host={r.host} onLan={r.net === LAN_NET} />
        <StatusLine palette={palette} id={node} net={net} lan={lan} />
        {r.dropped && r.clashWith && <p className="text-sm">{P.clashNote(nameOf(r.clashWith))}</p>}
        {!r.dropped && r.net !== LAN_NET && <p className="text-sm">{P.otherNetNote}</p>}
      </PanelText>

      <fieldset className="space-y-2 rounded-xl border p-3" style={{ borderColor: palette.line }} disabled={locked}>
        <legend className="px-1 text-sm font-semibold" style={{ color: palette.muted }}>
          {P.modeLabel}
        </legend>
        <div role="radiogroup" aria-label={P.modeLabel} className="flex flex-wrap gap-1.5">
          {(["manual", "auto"] as const).map((m) => (
            <SceneButton key={m} palette={palette} role="radio" aria-checked={editing.mode === m} active={editing.mode === m} onClick={() => setMode(m)}>
              {m === "manual" ? P.rigManual : P.rigAuto}
            </SceneButton>
          ))}
        </div>
        {editing.mode === "manual" ? (
          <div className="flex flex-wrap items-center gap-x-1 gap-y-2 tabular-nums" style={{ fontFamily: MONO }}>
            <span className="text-[17px] font-bold" style={{ color: palette.muted }}>
              {PREFIX}.
            </span>
            <Octet palette={palette} value={editing.net} label={P.third} disabled={locked} onChange={(n) => onDraft({ ...editing, net: n })} />
            <span className="text-[17px] font-bold" style={{ color: palette.muted }}>
              .
            </span>
            <Octet palette={palette} value={editing.host} label={P.fourth} disabled={locked} onChange={(n) => onDraft({ ...editing, host: n })} />
          </div>
        ) : (
          <p className="text-sm" style={{ color: palette.muted }}>
            {P.autoNote}
          </p>
        )}
        <p className="text-[13px] leading-snug" style={{ color: palette.muted }}>
          {COPY.parts.mask}
        </p>
        <SceneButton
          palette={palette}
          tone="primary"
          disabled={locked || !changed}
          lockedReason={locked ? P.locked : !changed ? P.saveLocked : null}
          onClick={() => onSave(editing)}
        >
          {P.save}
        </SceneButton>
      </fieldset>
    </div>
  );
}

/** The last ping, the way a terminal shows it, with one plain line on what it means. */
export function PingConsole({ palette, ping }: { palette: ScenePalette; ping: PingShown }) {
  const C = COPY.console;
  const from = nameOf(ping.from);
  const to = nameOf(ping.to);
  const lines =
    ping.why === "dropped"
      ? [C.noAddress]
      : ping.reply
        ? [0, 1, 2].map(() => C.reply(ping.address, ping.ms))
        : [C.timeout, C.timeout, C.timeout];
  const plain =
    ping.why === "ok"
      ? C.ok(from, to)
      : ping.why === "other-host"
        ? C.otherHost(nameOf(ping.replier!), to)
        : ping.why === "dropped"
          ? C.dropped(from)
          : ping.why === "other-net"
            ? C.otherNet
            : ping.why === "guest-wall"
              ? C.guestWall
              : C.nobody;
  const good = ping.why === "ok";
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold" style={{ color: palette.signal }}>
        {COPY.panel.consoleTitle}: {from} → {to}
      </p>
      <pre
        className="overflow-x-auto rounded-lg px-3 py-2 text-[13px] leading-relaxed tabular-nums"
        style={{ background: "rgba(0,0,0,0.4)", color: palette.text, fontFamily: MONO }}
      >
        <span style={{ color: palette.muted }}>{`> ${C.command(ping.address)}`}</span>
        {lines.map((l, i) => (
          <span key={i} className="block" style={{ color: ping.reply ? palette.text : palette.danger }}>
            {l}
          </span>
        ))}
      </pre>
      <p className="mt-1.5 flex items-start gap-1.5 text-sm" style={{ color: good ? palette.ok : palette.muted }}>
        {good ? <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} aria-hidden /> : <X className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} aria-hidden style={{ color: palette.danger }} />}
        <span>{plain}</span>
      </p>
    </div>
  );
}

/** While picking where to ping: every other device as a button, for a keyboard in the 3D view (and a sure tap anywhere). */
export function PingTargets({
  palette,
  from,
  net,
  onPing,
}: {
  palette: ScenePalette;
  from: NodeId;
  net: Network;
  onPing: (to: DeviceId) => void;
}) {
  const ids = DEVICES.filter((id) => id !== from);
  return (
    <div>
      <p className="mb-1.5 text-sm" style={{ color: palette.muted }}>
        {COPY.panel.pingTargets}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {ids.map((id) => (
          <SceneButton key={id} palette={palette} onClick={() => onPing(id)}>
            <span>{nameOf(id)}</span>
            <span className="text-xs font-normal tabular-nums opacity-80" style={{ fontFamily: MONO }}>
              {`${PREFIX}.${net[id].net}.${net[id].host}`}
            </span>
          </SceneButton>
        ))}
      </div>
    </div>
  );
}
