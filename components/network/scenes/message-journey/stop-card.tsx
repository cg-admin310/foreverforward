"use client";

// The "What this stop knows" card. Both views open the same one: in the side
// panel (with a close button), and as a smaller copy over the scene on small
// screens, where the side panel sits below the fold.

import { Eye, EyeOff, X } from "lucide-react";
import type { ScenePalette } from "../theme";
import { cardTitle, journeyCopy as copy, type JourneyFacts } from "./copy";
import { ADDRESSES, SITE, SITE_IP, VPN_IP, stopKnows, type JourneyNodeId, type Place } from "./model";

export function StopCard({
  id,
  place,
  tunnel,
  palette,
  compact = false,
  onClose,
}: {
  id: JourneyNodeId;
  place: Place;
  tunnel: boolean;
  palette: ScenePalette;
  /** The small copy shown over the scene: tighter, and without the closing sentence. */
  compact?: boolean;
  onClose?: () => void;
}) {
  const knows = stopKnows(id, place, tunnel);
  const filled: JourneyFacts = {
    site: SITE,
    siteIp: SITE_IP,
    vpnIp: VPN_IP,
    privateIp: ADDRESSES[place].private,
    publicIp: ADDRESSES[place].public,
  };
  const edge = id === "spy" ? palette.danger : palette.signal;
  const size = compact ? "text-[13px]" : "text-sm";
  return (
    <div
      className={`rounded-xl border ${compact ? "p-2.5 shadow-lg" : "p-3"}`}
      style={{ borderColor: edge, background: compact ? palette.panel : palette.raised, color: palette.text }}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {!compact && (
            <p className="text-xs font-semibold" style={{ color: palette.muted }}>
              {copy.card.heading}
            </p>
          )}
          <p className={`font-bold leading-snug ${compact ? "text-sm" : "text-lg"}`}>{cardTitle(id, place, SITE)}</p>
          {/* Says which setup this is, so the card can be compared with the tunnel on and off. */}
          <span
            className="mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold"
            style={{ background: compact ? palette.raised : palette.panel, color: tunnel ? palette.signal : palette.muted }}
          >
            {tunnel ? copy.card.tunnel.on : copy.card.tunnel.off}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.card.close}
            className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:opacity-80 focus-visible:outline-2 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
            style={{ color: palette.muted }}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      <p className="mt-2 text-xs font-semibold" style={{ color: palette.ok }}>
        {copy.card.sees}
      </p>
      <ul className={`mt-1 space-y-1 ${size}`}>
        {knows.sees.map((fact) => (
          <li key={fact} className="flex items-start gap-2">
            <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: palette.ok }} aria-hidden />
            <span>{copy.facts[fact](filled)}</span>
          </li>
        ))}
      </ul>

      <p className="mt-2 text-xs font-semibold" style={{ color: palette.muted }}>
        {copy.card.hidden}
      </p>
      {knows.hidden.length > 0 ? (
        <ul className={`mt-1 space-y-1 ${size}`} style={{ color: palette.muted }}>
          {knows.hidden.map((fact) => (
            <li key={fact} className="flex items-start gap-2">
              <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{copy.facts[fact](filled)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`mt-1 ${size}`} style={{ color: palette.muted }}>
          {copy.card.nothingHidden}
        </p>
      )}

      {!compact && (
        <p className="mt-3 border-t pt-2 text-sm leading-relaxed" style={{ borderColor: palette.line, color: palette.muted }}>
          {copy.notes[knows.note]}
        </p>
      )}
    </div>
  );
}
