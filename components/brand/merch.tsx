// Flat garment mockups drawn in SVG. Shading is a few translucent shapes over
// the garment color; the logo art itself stays flat (it is what gets stitched
// or printed).

import type { Direction, DirectionId, Garment } from "@/lib/brand/directions";
import { logos, schemeFor, type Art } from "@/lib/brand/mark";
import { ArtSvg } from "./art-svg";

function isDark(hex: string): boolean {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
}

/** Fits art inside a box, centered, keeping its proportions. */
function fit(art: Art, cx: number, cy: number, maxW: number, maxH: number) {
  const s = Math.min(maxW / art.w, maxH / art.h);
  const w = art.w * s;
  const h = art.h * s;
  return { x: cx - w / 2, y: cy - h / 2, width: w, height: h };
}

function Stitch({ id }: { id: string }) {
  return (
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="0.8" stdDeviation="0.6" floodColor="#000" floodOpacity="0.45" />
    </filter>
  );
}

/* ------------------------------------------------------------------ */

const TEE_BODY =
  "M148 34C165 60 235 60 252 34L318 52C345 62 372 92 394 132L344 168C336 158 330 150 322 142L326 430C250 441 150 441 74 430L78 142C70 150 64 158 56 168L6 132C28 92 55 62 82 52Z";

export function Tee({ id, garment, print }: { id: DirectionId; garment: Garment; print: "front" | "chest" }) {
  const set = logos[id];
  const colors = schemeFor(set, garment.color);
  const dark = isDark(garment.color);
  const shade = dark ? "#000" : "#1b1b1b";
  const fid = `bb-tee-${id}-${print}`;
  const art = print === "front" ? set.stacked : set.icon;
  const box = print === "front" ? fit(art, 200, 205, 170, 170) : fit(art, 262, 120, 40, 40);
  return (
    <svg viewBox="0 0 400 460" className="bb-garment" role="img" aria-label={`${garment.name} tee, ${print === "front" ? "large front print" : "small chest print"}`}>
      <defs>
        <clipPath id={`${fid}-clip`}>
          <path d={TEE_BODY} />
        </clipPath>
      </defs>
      <path d={TEE_BODY} fill={garment.color} />
      <g clipPath={`url(#${fid}-clip)`}>
        {/* inside of the back neck */}
        <path d="M148 34C170 20 230 20 252 34C235 60 165 60 148 34Z" fill={shade} opacity={dark ? 0.55 : 0.22} />
        {/* side and sleeve shadows */}
        <path d="M78 142L74 430L104 432L100 150Z" fill={shade} opacity="0.12" />
        <path d="M322 142L326 430L300 432L302 150Z" fill={shade} opacity="0.1" />
        <path d="M6 132L56 168L64 150L22 116Z" fill={shade} opacity="0.12" />
        <path d="M394 132L344 168L336 150L378 116Z" fill={shade} opacity="0.12" />
        {/* soft folds */}
        <path d="M120 300C150 330 170 380 160 430" stroke={shade} strokeWidth="10" fill="none" opacity="0.06" strokeLinecap="round" />
        <path d="M292 250C270 300 262 360 280 430" stroke={shade} strokeWidth="12" fill="none" opacity="0.05" strokeLinecap="round" />
        <path d="M200 70C210 110 206 130 214 150" stroke="#fff" strokeWidth="18" fill="none" opacity={dark ? 0.03 : 0.12} strokeLinecap="round" />
      </g>
      {/* collar rib */}
      <path d="M148 34C165 60 235 60 252 34" stroke={shade} strokeOpacity={dark ? 0.6 : 0.18} strokeWidth="11" fill="none" />
      <path d="M150 37C167 57 233 57 250 37" stroke={dark ? "#fff" : "#000"} strokeOpacity="0.08" strokeWidth="1.5" fill="none" />
      {/* seams */}
      <path d="M82 52C88 90 84 120 78 142" stroke={shade} strokeOpacity="0.25" strokeWidth="1.5" fill="none" />
      <path d="M318 52C312 90 316 120 322 142" stroke={shade} strokeOpacity="0.25" strokeWidth="1.5" fill="none" />
      <path d="M16 124L62 158M384 124L338 158" stroke={shade} strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="3 3" />
      <path d="M76 418C150 428 250 428 324 418" stroke={shade} strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
      <ArtSvg art={art} colors={colors} pad={3} {...box} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */

export function Cap({ d, garment, n }: { d: Direction; garment: Garment; n: number }) {
  const set = logos[d.id];
  const colors = schemeFor(set, garment.color);
  const dark = isDark(garment.color);
  const shade = "#000";
  const fid = `bb-cap-${d.id}-${n}`;
  const snap = d.merch.capStyle === "snapback";
  const art = d.id === "b" ? set.wordmark : set.icon;
  const crown = snap
    ? "M60 206C56 140 70 66 200 56C330 66 344 140 340 206C270 219 130 219 60 206Z"
    : "M62 206C58 132 112 74 200 72C288 74 342 132 338 206C270 220 130 220 62 206Z";
  const top = snap ? 56 : 72;
  // The bill seen from slightly above: attached along the crown, curving out toward the viewer.
  const bill = snap
    ? "M48 204C120 214 280 214 352 204C366 222 350 252 300 262C240 272 160 272 100 262C50 252 34 222 48 204Z"
    : "M54 204C120 216 280 216 346 204C358 228 330 268 270 276C224 282 176 282 130 276C70 268 42 228 54 204Z";
  const box = d.id === "b" ? fit(art, 200, 150, 150, 70) : fit(art, 200, 146, 84, 84);
  return (
    <svg viewBox="0 0 400 296" className="bb-garment" role="img" aria-label={`${garment.name} ${d.merch.capStyle}, embroidered front`}>
      <defs>
        <Stitch id={`${fid}-st`} />
        <clipPath id={`${fid}-clip`}>
          <path d={crown} />
        </clipPath>
      </defs>
      <path d={crown} fill={garment.color} />
      <g clipPath={`url(#${fid}-clip)`}>
        <path d="M60 206C56 150 80 100 120 82L140 206Z" fill={shade} opacity="0.14" />
        <path d="M340 206C344 150 320 100 280 82L262 206Z" fill={shade} opacity="0.12" />
        <ellipse cx="200" cy={top + 40} rx="90" ry="30" fill="#fff" opacity={dark ? 0.04 : 0.14} />
      </g>
      {/* panel seams */}
      <path d={`M200 ${top}C150 ${top + 12} 112 130 100 206`} stroke={shade} strokeOpacity="0.22" strokeWidth="1.6" fill="none" />
      <path d={`M200 ${top}C250 ${top + 12} 288 130 300 206`} stroke={shade} strokeOpacity="0.22" strokeWidth="1.6" fill="none" />
      {!snap && <path d={`M200 ${top}L200 206`} stroke={shade} strokeOpacity="0.2" strokeWidth="1.6" />}
      {/* eyelets */}
      <circle cx="122" cy={top + 44} r="4" fill={shade} opacity="0.35" />
      <circle cx="278" cy={top + 44} r="4" fill={shade} opacity="0.35" />
      {/* button */}
      <ellipse cx="200" cy={top + 1} rx="13" ry="6" fill={garment.color} />
      <ellipse cx="200" cy={top + 1} rx="13" ry="6" fill={shade} opacity="0.2" />
      {/* bill */}
      {/* underside showing below the front edge, then the top of the bill catching light */}
      <path d={bill} transform="translate(0 7)" fill={garment.color} />
      <path d={bill} transform="translate(0 7)" fill={shade} opacity="0.45" />
      <path d={bill} fill={garment.color} />
      <path d={bill} fill="#fff" opacity={dark ? 0.09 : 0.18} />
      <path d={snap ? "M62 214C130 226 270 226 338 214C344 232 330 248 296 254C240 262 160 262 104 254C70 248 56 232 62 214Z" : "M68 214C130 228 270 228 332 214C338 236 316 260 266 266C224 271 176 271 134 266C84 260 62 236 68 214Z"} stroke={shade} strokeOpacity="0.22" strokeWidth="1.4" strokeDasharray="3 3" fill="none" />
      <path d="M60 206C130 220 270 220 340 206" stroke={shade} strokeOpacity="0.35" strokeWidth="3" fill="none" />
      <g filter={`url(#${fid}-st)`}>
        <ArtSvg art={art} colors={colors} pad={3} {...box} />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */

export function Beanie({ d, garment, n }: { d: Direction; garment: Garment; n: number }) {
  const set = logos[d.id];
  const p = d.palette;
  const dark = isDark(garment.color);
  const fid = `bb-beanie-${d.id}-${n}`;
  const dome = "M76 214C72 104 130 46 200 44C270 46 328 104 324 214Z";
  const cuff = "M60 198C140 186 260 186 340 198L344 292C262 304 138 304 56 292Z";
  const domeRibs = Array.from({ length: 15 }, (_, i) => i - 7);
  const cuffRibs = Array.from({ length: 33 }, (_, i) => 60 + i * 8.6);

  // Woven patch: the direction's own ground; cuff embroidery: straight onto the knit.
  const patchBg = p.night;
  const patchArt = d.id === "b" ? set.wordmark : set.horizontal;
  const patchColors = schemeFor(set, patchBg);
  const cuffArt = set.wordmark;
  const cuffColors = schemeFor(set, garment.color);

  return (
    <svg viewBox="0 0 400 320" className="bb-garment" role="img" aria-label={`${garment.name} beanie, ${d.merch.beanieStyle === "patch" ? "woven patch" : "embroidered cuff"}`}>
      <defs>
        <Stitch id={`${fid}-st`} />
        <clipPath id={`${fid}-dome`}>
          <path d={dome} />
        </clipPath>
        <clipPath id={`${fid}-cuff`}>
          <path d={cuff} />
        </clipPath>
      </defs>
      <path d={dome} fill={garment.color} />
      <g clipPath={`url(#${fid}-dome)`}>
        {domeRibs.map((i) => (
          <path key={i} d={`M${200 + i * 4} 46C${200 + i * 14} 90 ${200 + i * 20} 150 ${200 + i * 19} 214`} stroke="#000" strokeOpacity="0.12" strokeWidth="2" fill="none" />
        ))}
        <path d="M76 214C72 130 100 80 140 60L150 214Z" fill="#000" opacity="0.12" />
        <ellipse cx="190" cy="90" rx="70" ry="30" fill="#fff" opacity={dark ? 0.05 : 0.15} />
      </g>
      <path d={cuff} fill={garment.color} />
      <g clipPath={`url(#${fid}-cuff)`}>
        <path d={cuff} fill="#000" opacity="0.06" />
        {cuffRibs.map((x) => (
          <path key={x} d={`M${x} 186L${x - 1} 306`} stroke="#000" strokeOpacity="0.14" strokeWidth="2.4" />
        ))}
        <path d="M56 186L64 306L96 306L90 186Z" fill="#000" opacity="0.1" />
        <path d="M60 198C140 186 260 186 340 198L340 206C260 194 140 194 60 206Z" fill="#000" opacity="0.18" />
      </g>
      {d.merch.beanieStyle === "patch" ? (
        <g filter={`url(#${fid}-st)`}>
          <rect x="138" y="220" width="124" height="54" rx="3" fill={patchBg} />
          <rect x="141.5" y="223.5" width="117" height="47" rx="2" fill="none" stroke={p.paper} strokeOpacity="0.3" strokeWidth="1" strokeDasharray="2 2" />
          <ArtSvg art={patchArt} colors={patchColors} {...fit(patchArt, 200, 247, 100, 34)} />
        </g>
      ) : (
        <g filter={`url(#${fid}-st)`}>
          <ArtSvg art={cuffArt} colors={cuffColors} pad={2} {...fit(cuffArt, 200, 246, 190, 30)} />
        </g>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */

export function MerchGrid({ d }: { d: Direction }) {
  const { tees, caps, beanies, capStyle, beanieStyle } = d.merch;
  return (
    <div className="bb-merch">
      <div className="bb-merch-group">
        <h4 className="bb-merch-title">Tee</h4>
        <div className="bb-merch-pair">
          <figure>
            <Tee id={d.id} garment={tees[0]} print="front" />
            <figcaption>{tees[0].name}, front print</figcaption>
          </figure>
          <figure>
            <Tee id={d.id} garment={tees[1]} print="chest" />
            <figcaption>{tees[1].name}, chest print</figcaption>
          </figure>
        </div>
      </div>
      <div className="bb-merch-group">
        <h4 className="bb-merch-title">{capStyle === "snapback" ? "Snapback" : "Dad hat"}, embroidered</h4>
        <div className="bb-merch-pair">
          {caps.map((g, i) => (
            <figure key={g.name}>
              <Cap d={d} garment={g} n={i} />
              <figcaption>{g.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div className="bb-merch-group">
        <h4 className="bb-merch-title">Beanie, {beanieStyle === "patch" ? "woven patch" : "cuff embroidery"}</h4>
        <div className="bb-merch-pair">
          {beanies.map((g, i) => (
            <figure key={g.name}>
              <Beanie d={d} garment={g} n={i} />
              <figcaption>{g.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
