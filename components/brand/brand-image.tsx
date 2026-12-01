// Lamplight logo art for generated images (favicon, apple icon, social card).
// Plain <svg> elements so next/og can render them; no fonts needed.

import { logos, toPath, type Art } from "@/lib/brand/mark";

export const MIDNIGHT = "#0F1E45";
export const MARIGOLD = "#F2A93B";

const lamplight = logos.b;

function Paths({ art, colors, skip = [] }: { art: Art; colors: Record<string, string>; skip?: string[] }) {
  return (
    <>
      {art.layers
        .filter((l) => !skip.includes(l.tone))
        .map((l, i) => (
          <path key={i} d={toPath(l.polys)} fill={colors[l.tone]} fillRule="evenodd" />
        ))}
    </>
  );
}

/** The icon tile at a given pixel size. `bleed` drops the tile and fills the whole square instead (for apple-touch icons). */
export function LamplightIcon({ size, bleed = false }: { size: number; bleed?: boolean }) {
  const art = lamplight.icon;
  const colors = lamplight.schemes.light;
  return (
    <div style={{ width: size, height: size, display: "flex", background: bleed ? MIDNIGHT : "transparent" }}>
      <svg width={size} height={size} viewBox={`0 0 ${art.w} ${art.h}`}>
        <Paths art={art} colors={colors} skip={bleed ? ["tile"] : []} />
      </svg>
    </div>
  );
}

/** The 1200x630 social card: the horizontal lockup on midnight with a marigold band. */
export function LamplightCard() {
  const art = lamplight.horizontal;
  const width = 880;
  const height = (art.h / art.w) * width;
  return (
    <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", background: MIDNIGHT }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={width} height={height} viewBox={`0 0 ${art.w} ${art.h}`}>
          <Paths art={art} colors={lamplight.schemes.dark} />
        </svg>
      </div>
      <div style={{ height: 64, background: MARIGOLD, display: "flex" }} />
    </div>
  );
}
