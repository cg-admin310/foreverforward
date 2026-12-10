"use client";

// Subnet It as a diagram: the same LAN party as plain buttons, so everything
// works with a keyboard or a screen reader. The router and the guest area sit
// on top, the switch under the router, and every rig hangs off the switch.
// Each card shows its address with the network part picked out, and its state
// in words and an icon, never by color alone.

import { Check, X } from "lucide-react";
import { CABLE } from "../kit";
import type { SceneBrand, ScenePalette } from "../theme";
import { COPY, nameOf } from "./copy";
import { LAN_NET, PREFIX, RIGS, isDevice, type DeviceId, type Lan, type Network, type NodeId, type PingResult } from "./model";

export interface PingShown extends PingResult {
  /** Counts up with every ping, so the same ping twice still replays. */
  n: number;
}

export interface SubnetViewProps {
  lan: Lan;
  net: Network;
  palette: ScenePalette;
  brand: SceneBrand;
  selected: NodeId | null;
  /** The device a ping is being sent from, while the learner picks where to. */
  pingFrom: DeviceId | null;
  lastPing: PingShown | null;
  /** What "Show me" is pointing at. */
  hint: NodeId[];
  reducedMotion: boolean;
  /** The challenge clock is on the stage (top-right), so leave room for it. */
  clockShown?: boolean;
  onPick: (id: NodeId) => void;
  /** A tap on empty stage. */
  onMiss?: () => void;
}

export type Tone = "ok" | "danger" | "neutral";

/** A device's state, in a word or two and as a tone, for both views. */
export function deviceStatus(id: NodeId, net: Network, lan: Lan): { tone: Tone; short: string; long: string } {
  const S = COPY.status;
  const T = COPY.short;
  if (id === "router") return { tone: "neutral", short: S.router, long: S.router };
  if (id === "switch") return { tone: "neutral", short: COPY.diagram.noIp, long: COPY.diagram.noIp };
  if (id === "wifi" || id === "phone") {
    return lan.guest === "apart"
      ? { tone: "ok", short: T.guestApart, long: S.guestApart }
      : { tone: "danger", short: T.guestOpen, long: S.guestOpen };
  }
  const r = net[id];
  if (r.dropped) return { tone: "danger", short: T.clash, long: S.clash };
  if (r.net !== LAN_NET) return { tone: "danger", short: T.otherNet, long: S.noGames };
  return { tone: "ok", short: T.ok, long: S.inLobby };
}

/** What a card says about the last ping: where it started, where it went, who answered, where it stopped. */
function pingTag(id: NodeId, ping: PingShown | null): { text: string; bad: boolean } | null {
  if (!ping) return null;
  const D = COPY.diagram;
  if (ping.stop === id && !ping.reply) return { text: D.stopped, bad: true };
  if (ping.replier === id && ping.replier !== ping.to) return { text: D.answered, bad: true };
  if (ping.from === id) return { text: D.pingFrom, bad: false };
  if (ping.to === id) return { text: D.pingTo, bad: !ping.reply || ping.replier !== ping.to };
  return null;
}

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

export function SubnetFlat({ lan, net, palette, selected, pingFrom, lastPing, hint, clockShown = false, onPick }: SubnetViewProps) {
  const lit = new Set<NodeId>(lastPing && !pingFrom ? lastPing.path : []);
  const pingOk = !!lastPing?.reply && lastPing.replier === lastPing.to;
  const cableColor = (a: NodeId, b: NodeId) =>
    lit.has(a) && lit.has(b) ? (pingOk ? palette.ok : lastPing?.reply ? palette.signal : palette.danger) : CABLE.ethernet;
  const apart = lan.guest === "apart";

  const card = (id: NodeId) => {
    const status = deviceStatus(id, net, lan);
    const r = isDevice(id) ? net[id] : null;
    const isSel = selected === id;
    const hinted = hint.includes(id);
    const source = pingFrom === id;
    const tag = source ? { text: COPY.diagram.pingFrom, bad: false } : pingFrom ? null : pingTag(id, lastPing);
    const toneColor = status.tone === "ok" ? palette.ok : status.tone === "danger" ? palette.danger : palette.muted;
    const address = r ? `${PREFIX}.${r.net}.${r.host}` : null;
    const label = [
      nameOf(id),
      address,
      status.long,
      tag ? tag.text : null,
      isSel ? COPY.diagram.selected : null,
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <button
        key={id}
        type="button"
        onClick={() => onPick(id)}
        aria-pressed={isSel}
        aria-label={label}
        className="block w-full min-w-0 rounded-xl border-2 px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 [@media(pointer:coarse)]:min-h-11"
        style={{
          background: isSel ? palette.raised : palette.panel,
          borderColor: isSel || hinted || source ? palette.signal : status.tone === "danger" ? palette.danger : palette.line,
          borderStyle: status.tone === "danger" && !isSel && !hinted ? "dashed" : "solid",
          outlineColor: palette.signal,
          color: palette.text,
        }}
      >
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <span className="text-[14px] font-bold leading-tight">{nameOf(id)}</span>
          {tag && (
            <span
              className="rounded px-1.5 py-px text-[12px] font-semibold leading-snug"
              style={{ background: palette.bg, color: tag.bad ? palette.danger : palette.signal }}
            >
              {tag.text}
            </span>
          )}
        </span>
        {r && (
          <span className="mt-0.5 block whitespace-nowrap text-[14px] tabular-nums leading-snug" style={{ fontFamily: MONO }}>
            <span style={{ color: r.net === LAN_NET && r.segment === "lan" ? palette.signal : palette.danger }}>{`${PREFIX}.${r.net}`}</span>
            <span style={{ color: palette.text }}>{`.${r.host}`}</span>
          </span>
        )}
        <span className="mt-0.5 flex items-center gap-1 text-[12px] font-semibold leading-snug" style={{ color: toneColor }}>
          {status.tone === "ok" ? (
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden />
          ) : status.tone === "danger" ? (
            <X className="h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden />
          ) : null}
          {status.short}
        </span>
      </button>
    );
  };

  // A short cable between two cards: solid for Ethernet, dashed for Wi-Fi.
  const cable = (a: NodeId, b: NodeId, dir: "v" | "h", wifi = false) => {
    const color = cableColor(a, b);
    const on = lit.has(a) && lit.has(b);
    return (
      <span
        aria-hidden
        className={dir === "v" ? "mx-auto block h-4 w-0" : "block h-0 w-3 self-center"}
        style={dir === "v" ? { borderLeft: `${on ? 4 : 3}px ${wifi ? "dashed" : "solid"} ${color}` } : { borderTop: `${on ? 4 : 3}px ${wifi ? "dashed" : "solid"} ${color}` }}
      />
    );
  };

  return (
    // Room at the bottom for the stage's buttons and verdicts, which sit over it.
    <div className={clockShown ? "p-3 pb-28 pt-24 sm:p-4 sm:pb-28 sm:pt-24" : "p-3 pb-28 sm:p-4 sm:pb-28"} style={{ background: palette.bg }}>
      <p className="mx-auto mb-2 max-w-[560px] text-[13px] leading-snug [@media(pointer:coarse)]:hidden" style={{ color: palette.muted }}>
        {COPY.diagram.help}
      </p>
      <p className="mx-auto mb-2 hidden max-w-[560px] text-[13px] leading-snug [@media(pointer:coarse)]:block" style={{ color: palette.muted }}>
        {COPY.diagram.touch}
      </p>
      <div className="mx-auto max-w-[560px]" role="group" aria-label={COPY.diagram.aria}>
        {/* The router, and the guest area beside it */}
        <div className="flex items-stretch">
          <div className="flex min-w-0 flex-1 flex-col">
            {card("router")}
            <span className="flex-1" />
            {cable("router", "switch", "v")}
          </div>
          {cable("router", "wifi", "h")}
          <div
            className="flex min-w-0 flex-1 flex-col rounded-xl border-2 p-1.5"
            style={{ borderColor: apart ? palette.ok : palette.line, borderStyle: "dashed" }}
          >
            <p className="mb-1 px-1 text-[12px] font-semibold leading-snug" style={{ color: apart ? palette.ok : palette.muted }}>
              {apart ? COPY.diagram.guestApart : COPY.diagram.guestSame}
            </p>
            {card("wifi")}
            {cable("wifi", "phone", "v", true)}
            {card("phone")}
          </div>
        </div>

        {/* The switch, full width: every rig plugs into it */}
        <div className="w-[calc(50%-6px)] min-w-0">
          {card("switch")}
          <span aria-hidden className="mx-auto block h-2 w-0" style={{ borderLeft: `3px solid ${CABLE.ethernet}` }} />
        </div>

        <div className="relative">
          {/* The switch's long run of ports, along the top of the rigs */}
          <span aria-hidden className="block h-0" style={{ borderTop: `3px solid ${CABLE.ethernet}` }} />
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 sm:grid-cols-3">
            {RIGS.map((id) => (
              <div key={id} className="flex min-w-0 flex-col">
                {cable("switch", id, "v")}
                {card(id)}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[12px] font-semibold" style={{ color: palette.muted }}>
          {COPY.diagram.lan}
        </p>
      </div>
    </div>
  );
}
