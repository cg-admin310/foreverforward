import { HEADLINE, SPECIMEN_PARAGRAPH, type Direction } from "@/lib/brand/directions";

export function TypeSpecimen({ d }: { d: Direction }) {
  const p = d.palette;
  return (
    <div className="bb-specimen" style={{ background: p[d.specimen.bg], color: p[d.specimen.fg] }}>
      <div className="bb-specimen-faces">
        <div className="bb-face">
          <span className="bb-face-glyph bb-display" aria-hidden="true">
            Ff
          </span>
          <p className="bb-face-name">
            {d.display.family} <span style={{ color: p[d.specimen.muted] }}>display, {d.display.weight}</span>
          </p>
          <p className="bb-face-why" style={{ color: p[d.specimen.muted] }}>
            {d.display.why}
          </p>
        </div>
        <div className="bb-face">
          <span className="bb-face-glyph bb-body-face" aria-hidden="true">
            Ff
          </span>
          <p className="bb-face-name">
            {d.body.family} <span style={{ color: p[d.specimen.muted] }}>text, 400 and 600</span>
          </p>
          <p className="bb-face-why" style={{ color: p[d.specimen.muted] }}>
            {d.body.why}
          </p>
        </div>
      </div>

      <div className="bb-specimen-set">
        <p className="bb-display bb-specimen-headline">{HEADLINE}</p>
        <p className="bb-display bb-specimen-sub">Future Tech Saturdays</p>
        <p className="bb-body-face bb-specimen-body">{SPECIMEN_PARAGRAPH}</p>
        <button type="button" className="bb-btn bb-btn-primary">
          Find your program
        </button>
      </div>
    </div>
  );
}
