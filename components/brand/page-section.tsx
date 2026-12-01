import { HEADLINE, LEDE, SAMPLE_DATES, type Direction } from "@/lib/brand/directions";
import { logos, schemeFor } from "@/lib/brand/mark";
import { ArtSvg } from "./art-svg";

/**
 * A real page section (top bar, hero, what's next) drawn entirely from the
 * direction's tokens. Colors come in through the [data-brand] wrapper's CSS
 * variables; see brand-board.css.
 */
export function PageSection({ d }: { d: Direction }) {
  const set = logos[d.id];
  const ground = d.palette[d.section.bg];
  const colors = schemeFor(set, ground);

  return (
    <div className="bb-site" aria-label={`Home page hero in ${d.name}`} role="group">
      <div className="bb-site-bar">
        <ArtSvg art={set.horizontal} colors={colors} className="bb-site-logo" title="Forever Forward" />
        <span className="bb-site-links" aria-hidden="true">
          <span>Programs</span>
          <span>Learning Network</span>
          <span>Get involved</span>
        </span>
      </div>

      <div className="bb-site-hero">
        <div className="bb-site-copy">
          <h3 className="bb-display bb-site-headline">{HEADLINE}</h3>
          <p className="bb-site-lede">{LEDE}</p>
          <div className="bb-site-actions">
            <button type="button" className="bb-btn bb-btn-primary">
              Find your program
            </button>
            <button type="button" className="bb-btn bb-btn-secondary">
              Bring us to your organization
            </button>
          </div>
        </div>
        {d.id !== "b" ? (
          <div className="bb-site-art" aria-hidden="true">
            <ArtSvg art={set.icon} colors={colors} pad={3} />
          </div>
        ) : null}
      </div>

      <div className="bb-site-strip">
        <p className="bb-site-strip-label">What&apos;s next</p>
        <ul>
          {SAMPLE_DATES.map((e) => (
            <li key={e.date}>
              <span className="bb-site-date">
                <span>{e.day}</span> {e.date}
              </span>
              <span className="bb-site-event">{e.title}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
