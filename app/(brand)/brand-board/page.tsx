import { notFound } from "next/navigation";
import { ArtSvg } from "@/components/brand/art-svg";
import { DirectionSection } from "@/components/brand/direction-section";
import { directions } from "@/lib/brand/directions";
import { logos } from "@/lib/brand/mark";

// Private review page. In production it only exists when BRAND_BOARD=1.
export default function BrandBoardPage() {
  if (process.env.NODE_ENV === "production" && process.env.BRAND_BOARD !== "1") notFound();

  return (
    <main className="bb-board" id="top">
      <header className="bb-intro bb-wrap">
        <p className="bb-intro-kicker">Forever Forward brand board, private draft</p>
        <h1 className="bb-intro-title">Three directions. Lamplight is the one.</h1>
        <p className="bb-intro-lede">
          TJ picked Lamplight on December 1, 2026. All three directions stay here, complete, as the record of the
          choice: color with contrast checks, type, an original logo in every lockup, merch, a share card and a real page
          section. Olive green is gone from all three.
        </p>
        <nav aria-label="Directions" className="bb-pick">
          {directions.map((d) => (
            <a key={d.id} href={`#direction-${d.id}`} className="bb-pick-card" style={{ background: d.palette.night, color: d.palette.paper }}>
              <ArtSvg art={logos[d.id].icon} colors={logos[d.id].schemes.dark} className="bb-pick-icon" />
              <span className="bb-pick-text">
                <span className="bb-pick-letter" style={{ color: d.palette["brand-soft"] }}>
                  {d.letter}
                  {d.chosen ? <span className="bb-chosen" style={{ background: d.palette.brand, color: d.palette.night }}>Chosen</span> : null}
                </span>
                <span className="bb-pick-name">{d.name}</span>
                <span className="bb-pick-idea">{d.idea}</span>
              </span>
              <span className="bb-pick-bar" aria-hidden="true">
                {(["night", "brand", "signal", "brand-soft", "paper"] as const).map((k) => (
                  <i key={k} style={{ background: d.palette[k] }} />
                ))}
              </span>
            </a>
          ))}
        </nav>
      </header>

      {directions.map((d) => (
        <DirectionSection key={d.id} d={d} />
      ))}

      <footer className="bb-wrap bb-foot">
        <p>
          Logos are drawn as filled SVG paths from <code>lib/brand/mark.ts</code>, three thread colors or fewer, no gradients.
          Colors and contrast pairs live in <code>lib/brand/directions.ts</code>.
        </p>
        <a href="#top" className="bb-top-link">
          Back to the top
        </a>
      </footer>
    </main>
  );
}
