import { HEADLINE, type Direction } from "@/lib/brand/directions";
import { logos } from "@/lib/brand/mark";
import { ArtSvg } from "./art-svg";

/** A 1200x630 link-preview card, drawn at any width (sizes are in container units). */
export function ShareCard({ d }: { d: Direction }) {
  const set = logos[d.id];
  const p = d.palette;

  if (d.id === "a") {
    return (
      <figure className="bb-share" aria-label="Share card, 1200 by 630">
        <div className="bb-share-card bb-share-a" style={{ background: p.night, color: p.paper }}>
          <ArtSvg art={set.icon} colors={set.schemes.dark} className="bb-share-a-mark" />
          <p className="bb-display bb-share-a-head">{HEADLINE}</p>
          <div className="bb-share-a-foot">
            <ArtSvg art={set.wordmark} colors={set.schemes.dark} className="bb-share-a-word" />
            <span style={{ color: p["brand-soft"] }}>4everforward.net</span>
          </div>
        </div>
        <figcaption>Share card, 1200 × 630</figcaption>
      </figure>
    );
  }

  if (d.id === "b") {
    return (
      <figure className="bb-share" aria-label="Share card, 1200 by 630">
        <div className="bb-share-card bb-share-b" style={{ background: p.night, color: p.paper }}>
          <ArtSvg art={set.wordmark} colors={set.schemes.dark} className="bb-share-b-word" />
          <p className="bb-display bb-share-b-head">{HEADLINE}</p>
          <div className="bb-share-b-foot" style={{ background: p.brand, color: p.night }}>
            <span>Free tech classes and help across Greater Los Angeles</span>
            <span>4everforward.net</span>
          </div>
        </div>
        <figcaption>Share card, 1200 × 630</figcaption>
      </figure>
    );
  }

  return (
    <figure className="bb-share" aria-label="Share card, 1200 by 630">
      <div className="bb-share-card bb-share-c" style={{ background: p.paper, color: p.ink }}>
        <div className="bb-share-c-text">
          <p className="bb-display bb-share-c-head">{HEADLINE}</p>
          <span className="bb-share-c-url" style={{ color: p.muted }}>
            4everforward.net
          </span>
        </div>
        <div className="bb-share-c-panel" style={{ background: p.brand }}>
          <ArtSvg art={set.icon} colors={set.schemes.light} className="bb-share-c-mark" pad={3} />
        </div>
      </div>
      <figcaption>Share card, 1200 × 630</figcaption>
    </figure>
  );
}
