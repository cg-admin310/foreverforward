import type { CSSProperties } from "react";
import { toPath, type Art, type Poly } from "@/lib/brand/mark";

const cache = new WeakMap<Poly[], string>();
function d(polys: Poly[]): string {
  let s = cache.get(polys);
  if (!s) {
    s = toPath(polys);
    cache.set(polys, s);
  }
  return s;
}

interface Props {
  art: Art;
  /** Tone colors (full color). Ignored when `mono` is set. */
  colors?: Record<string, string>;
  /** Render the one-color version in this color. */
  mono?: string;
  /** Accessible name. Omit for decorative use inside a larger drawing. */
  title?: string;
  className?: string;
  style?: CSSProperties;
  /** Placement when nested inside another <svg>. */
  x?: number;
  y?: number;
  width?: number | string;
  height?: number | string;
  /** Extra room around the art, in art units (for outlines). */
  pad?: number;
}

/** Draws logo art as filled SVG paths. */
export function ArtSvg({ art, colors, mono, title, className, style, x, y, width, height, pad = 0 }: Props) {
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true as const, focusable: "false" as const };
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${art.w + pad * 2} ${art.h + pad * 2}`}
      className={className}
      style={style}
      x={x}
      y={y}
      width={width}
      height={height}
      preserveAspectRatio="xMidYMid meet"
      {...a11y}
    >
      {mono ? (
        <path d={d(art.mono)} fill={mono} fillRule="evenodd" />
      ) : (
        art.layers.map((l, i) => (
          <g key={i}>
            {l.edge && colors ? (
              <path
                d={d(l.polys)}
                fill={colors[l.edge.tone]}
                stroke={colors[l.edge.tone]}
                strokeWidth={l.edge.width}
                strokeLinejoin="round"
                fillRule="evenodd"
              />
            ) : null}
            <path d={d(l.polys)} fill={colors?.[l.tone] ?? "currentColor"} fillRule="evenodd" />
          </g>
        ))
      )}
    </svg>
  );
}
