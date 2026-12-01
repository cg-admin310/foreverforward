// Lamplight icon for generated PNGs (app/icon.tsx, app/apple-icon.tsx and the
// favicon export). next/og draws the art from an SVG data image, which renders
// the evenodd paths reliably.

import { logos } from "@/lib/brand/mark";
import { artSvg } from "@/lib/brand/svg";

export const MIDNIGHT = "#0F1E45";

const lamplight = logos.b;

function dataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/**
 * The icon at a given pixel size. `bleed` fills the whole square with midnight
 * and drops the tile's rounded corners (for apple-touch icons, which iOS rounds).
 */
export function LamplightIcon({ size, bleed = false }: { size: number; bleed?: boolean }) {
  const colors = bleed ? { ...lamplight.schemes.light, tile: MIDNIGHT } : lamplight.schemes.light;
  const svg = artSvg(lamplight.icon, { colors });
  return (
    <div style={{ width: size, height: size, display: "flex", background: bleed ? MIDNIGHT : "transparent" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered by next/og, not the browser */}
      <img src={dataUri(svg)} width={size} height={size} alt="" />
    </div>
  );
}
