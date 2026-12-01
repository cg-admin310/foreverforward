import type { CSSProperties } from "react";
import { PALETTE_KEYS, type Direction } from "@/lib/brand/directions";
import { logos } from "@/lib/brand/mark";
import { ArtSvg } from "./art-svg";
import { LogoSheet } from "./logo-sheet";
import { MerchGrid } from "./merch";
import { PageSection } from "./page-section";
import { PalettePanel } from "./palette-panel";
import { ShareCard } from "./share-card";
import { TypeSpecimen } from "./type-specimen";

/** The direction's tokens as CSS variables on its [data-brand] wrapper. */
function tokens(d: Direction): CSSProperties {
  const p = d.palette;
  const s = d.section;
  const vars: Record<string, string> = {};
  for (const k of PALETTE_KEYS) vars[`--bb-${k}`] = p[k];
  Object.assign(vars, {
    "--bb-display": `var(${d.display.cssVar})`,
    "--bb-display-weight": String(d.display.weight),
    "--bb-display-stretch": d.display.stretch ?? "100%",
    "--bb-display-fvs": d.display.stretch ? `"wdth" ${parseFloat(d.display.stretch)}` : "normal",
    "--bb-display-case": d.display.transform ?? "none",
    "--bb-display-tracking": d.display.tracking ?? "0",
    "--bb-display-leading": String(d.display.leading ?? 1.05),
    "--bb-body": `var(${d.body.cssVar})`,
    "--bb-s-bg": p[s.bg],
    "--bb-s-fg": p[s.fg],
    "--bb-s-lede": p[s.lede],
    "--bb-s-btn-bg": p[s.btnBg],
    "--bb-s-btn-fg": p[s.btnFg],
    "--bb-s-btn2": p[s.btn2],
    "--bb-s-strip-bg": p[s.stripBg],
    "--bb-s-strip-fg": p[s.stripFg],
    "--bb-s-strip-date": p[s.stripDate],
    "--bb-s-focus": p[s.focus],
  });
  return vars as CSSProperties;
}

export function DirectionSection({ d }: { d: Direction }) {
  const set = logos[d.id];
  const p = d.palette;
  const hid = `direction-${d.id}-title`;

  return (
    <section id={`direction-${d.id}`} data-brand={d.id} style={tokens(d)} className="bb-direction" aria-labelledby={hid}>
      <header className="bb-dir-head" style={{ background: p.night, color: p.paper }}>
        <div className="bb-wrap bb-dir-head-inner">
          <div>
            <p className="bb-dir-letter" style={{ color: p["brand-soft"] }}>
              Direction {d.letter}
              {d.chosen ? (
                <span className="bb-chosen" style={{ background: p.brand, color: p.night }}>
                  Chosen
                </span>
              ) : null}
            </p>
            <h2 id={hid} className="bb-display bb-dir-name">
              {d.name}
            </h2>
            <p className="bb-dir-idea">{d.idea}</p>
          </div>
          <ArtSvg art={set.stacked} colors={set.schemes.dark} className="bb-dir-mark" title={`${d.name} logo`} />
        </div>
      </header>

      <div className="bb-wrap bb-dir-body">
        <div className="bb-block">
          <h3 className="bb-block-title">Color</h3>
          <PalettePanel d={d} />
        </div>

        <div className="bb-block">
          <h3 className="bb-block-title">Type</h3>
          <TypeSpecimen d={d} />
        </div>

        <div className="bb-block">
          <h3 className="bb-block-title">Logo</h3>
          <LogoSheet d={d} />
        </div>

        <div className="bb-block">
          <h3 className="bb-block-title">Merch</h3>
          <MerchGrid d={d} />
        </div>

        <div className="bb-block">
          <h3 className="bb-block-title">In use</h3>
          <div className="bb-in-use">
            <ShareCard d={d} />
            <PageSection d={d} />
          </div>
          <p className="bb-note">Dates in the strip are sample content for layout.</p>
        </div>

        <div className="bb-block bb-why">
          <h3 className="bb-block-title">Why it fits</h3>
          <div className="bb-why-grid">
            <p className="bb-why-text">{d.why}</p>
            <figure className="bb-stage" style={{ background: d.scene.stage }}>
              <div className="bb-stage-floor" aria-hidden="true">
                <span className="bb-stage-beam" style={{ background: d.scene.signal, boxShadow: `0 0 18px 4px ${d.scene.signal}` }} />
                <span className="bb-stage-node" style={{ background: d.scene.signal, boxShadow: `0 0 22px 6px ${d.scene.signal}` }} />
              </div>
              <figcaption style={{ color: "#fff" }}>
                <span className="bb-stage-chips">
                  <span><i style={{ background: d.scene.stage }} /> Stage {d.scene.stage}</span>
                  <span><i style={{ background: d.scene.signal }} /> Signal {d.scene.signal}</span>
                </span>
                {d.scene.note}
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
