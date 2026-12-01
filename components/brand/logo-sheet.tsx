import type { Direction } from "@/lib/brand/directions";
import { logos } from "@/lib/brand/mark";
import { ArtSvg } from "./art-svg";

function threads(colors: Record<string, string>): string[] {
  return [...new Set(Object.values(colors))];
}

export function LogoSheet({ d }: { d: Direction }) {
  const set = logos[d.id];
  const p = d.palette;
  const dark = set.schemes.dark;
  const light = set.schemes.light;

  return (
    <div className="bb-logo-sheet">
      <div className="bb-logo-concept">
        <p className="bb-logo-idea">{d.logo.concept}</p>
        <p>{d.logo.story}</p>
        <div className="bb-threads">
          <span>Thread colors on dark</span>
          {threads(dark).map((c) => (
            <span key={c} className="bb-thread" style={{ background: c }} title={c} />
          ))}
          <span>on light</span>
          {threads(light).map((c) => (
            <span key={c} className="bb-thread" style={{ background: c }} title={c} />
          ))}
        </div>
      </div>

      <div className="bb-logo-grid">
        <figure className="bb-tile bb-tile-wide" style={{ background: p.night }}>
          <ArtSvg art={set.horizontal} colors={dark} title="Forever Forward horizontal logo on dark" className="bb-art-h" />
          <figcaption style={{ color: p.paper }}>Horizontal, full color on dark</figcaption>
        </figure>
        <figure className="bb-tile bb-tile-wide" style={{ background: p.paper }}>
          <ArtSvg art={set.horizontal} colors={light} title="Forever Forward horizontal logo on light" className="bb-art-h" />
          <figcaption style={{ color: p.muted }}>Horizontal, full color on light</figcaption>
        </figure>
        <figure className="bb-tile" style={{ background: p.paper }}>
          <ArtSvg art={set.stacked} colors={light} title="Forever Forward stacked logo" className="bb-art-s" />
          <figcaption style={{ color: p.muted }}>Stacked</figcaption>
        </figure>
        <figure className="bb-tile" style={{ background: p.night }}>
          <ArtSvg art={set.icon} colors={dark} title="Forever Forward icon" className="bb-art-i" />
          <figcaption style={{ color: p.paper }}>Icon only</figcaption>
        </figure>
        <figure className="bb-tile" style={{ background: p.paper }}>
          <div className="bb-mono-row">
            <ArtSvg art={set.stacked} mono={p.ink} title="Forever Forward stacked logo, one color" className="bb-art-s" />
          </div>
          <figcaption style={{ color: p.muted }}>One color, for single-thread stitching and stamps</figcaption>
        </figure>
        <figure className="bb-tile" style={{ background: p.brand }}>
          <div className="bb-mono-row">
            <ArtSvg art={set.icon} mono={p.night} title="Forever Forward icon, one color" className="bb-art-i" />
          </div>
          <figcaption style={{ color: p.night }}>One color, icon</figcaption>
        </figure>
      </div>

      <div className="bb-sizes">
        {[
          { bg: p.night, colors: dark, fg: p.paper, label: "on dark" },
          { bg: p.paper, colors: light, fg: p.muted, label: "on light" },
        ].map((row) => (
          <div key={row.label} className="bb-size-row" style={{ background: row.bg }}>
            {[16, 32, 180].map((px) => (
              <figure key={px} className="bb-size">
                <ArtSvg art={set.icon} colors={row.colors} width={px} height={px} title={`Icon at ${px} pixels ${row.label}`} />
                <figcaption style={{ color: row.fg }}>{px} px</figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
