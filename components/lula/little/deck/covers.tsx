// Covers for the five games, drawn from the games' own pieces. When a painted
// one is ready, add its file name to PAINTED and it takes over.

import type { GameId } from "@/lib/lula/little/deck/deck";

const PAINTED: Partial<Record<GameId, string>> = {};
const solo = (id: string, x: number, y: number, w: number) => <image href={`/images/lula/solo/${id}.webp`} x={x} y={y} width={w} height={w} />;
const flag = (x: number, y: number) => <path d={`M${x} ${y + 34}V${y}l24 9-24 9`} fill="#ff7a5c" stroke="#101d38" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />;
const zap = (x: number, y: number) => <path d={`M${x + 12} ${y}L${x} ${y + 18}h9l-3 14 14-19h-9z`} fill="#ffc542" stroke="#101d38" strokeWidth="3" strokeLinejoin="round" />;
const house = (x: number, y: number, on: boolean) => <g key={x} transform={`translate(${x} ${y})`}><path d="M0 34 34 4l34 30v56H0z" fill={on ? "#ffe9a8" : "#2c3f86"} /><path d="M-7 38 34 0l41 38" fill="none" stroke={on ? "#ff9d76" : "#46599f"} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><path d="M12 44h16v18H12zM42 44h16v46H42z" fill={on ? "#ffb92e" : "#0a1230"} /></g>;

const ART: Record<GameId, React.ReactNode> = {
  "bot-route": <>
    <g transform="translate(26 30) skewX(-8)">{["......", ".#.##.", ".#....", "...#.."].flatMap((r, y) => [...r].map((c, x) => <rect key={`${x}${y}`} x={x * 46} y={y * 36} width="42" height="32" rx="7" fill={c === "#" ? "#10333f" : "#d8fff6"} />))}</g>
    <path d="M46 156V46h92" fill="none" stroke="#ff7a5c" strokeWidth="7" strokeDasharray="1 14" strokeLinecap="round" />
    {zap(158, 28)}{flag(238, 86)}{solo("skim", 10, 98, 78)}
  </>,
  "light-the-block": <>
    <rect width="320" height="190" fill="#17224d" />
    {[[28, 22], [98, 40], [190, 18], [262, 34], [298, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.4" fill="#ffe9a8" />)}
    {house(22, 60, true)}{house(124, 60, true)}{house(228, 60, false)}
    <path d="M56 150v18h108v-18M164 168h98v-18" fill="none" stroke="#ffc542" strokeWidth="6" strokeLinejoin="round" /><path d="M214 168h48v-18" fill="none" stroke="#46599f" strokeWidth="6" />
    <rect x="176" y="150" width="50" height="34" rx="9" fill="#fffdf5" /><text x="201" y="173" textAnchor="middle" fontSize="17" fontWeight="700" fill="#101d38">AND</text>
  </>,
  "sky-mail": <>
    <rect width="320" height="190" fill="#1b1750" />
    <path d="M40 140 110 54l90 26 80-44M110 54l28 98 62-72 74 66M40 140l98 12 136-6" fill="none" stroke="#7f92e0" strokeWidth="4" /><path d="M40 140 110 54l90 26 74 66" fill="none" stroke="#ffc542" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    {[[40, 140, "#4fd8c4"], [110, 54, "#ffe9a8"], [200, 80, "#ffe9a8"], [280, 36, "#22316a"], [138, 152, "#22316a"], [274, 146, "#ff7a5c"]].map(([x, y, f]) => <circle key={`${x}`} cx={x} cy={y} r="13" fill={`${f}`} stroke="#fff" strokeWidth="3" />)}
    <g transform="translate(142 44) rotate(16)"><rect width="42" height="30" rx="5" fill="#fffdf5" stroke="#101d38" strokeWidth="4" /><path d="M2 4l19 14L40 4" fill="none" stroke="#101d38" strokeWidth="4" /></g>
  </>,
  "secret-codes": <>
    <circle cx="112" cy="98" r="82" fill="#5a35a8" /><circle cx="112" cy="98" r="54" fill="#fffdf5" /><circle cx="112" cy="98" r="22" fill="#ffc542" stroke="#101d38" strokeWidth="4" />
    {[..."BKTFXAMQ"].map((c, i) => <g key={c} transform={`rotate(${i * 45} 112 98)`}><text x="112" y="38" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff">{c}</text><text x="112" y="68" textAnchor="middle" fontSize="19" fontWeight="700" fill="#101d38">{"GRSDOELN"[i]}</text></g>)}
    {[1, 0, 1, 1, 0].map((on, i) => <circle key={i} cx={222 + i * 19} cy="46" r="7.5" fill={on ? "#ffc542" : "none"} stroke="#101d38" strokeWidth="3.5" />)}
    <path d="M222 78h24v24M264 78v24h24V78M222 124h24M222 124v24h24M276 124l14 24 14-24" fill="none" stroke="#101d38" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="276" cy="90" r="4" fill="#101d38" />
  </>,
  "spot-the-trick": <>
    <g transform="rotate(-6 120 100)"><rect x="66" y="10" width="116" height="176" rx="20" fill="#101d38" /><rect x="75" y="24" width="98" height="148" rx="9" fill="#eef2ff" /><path d="M96 84h56v44H96z" fill="#8f5bdc" /><path d="M88 66h72v20H88zM118 66h12v62h-12z" fill="#ffc542" /><path d="M124 64c-24-4-22-26-8-20 6 3 8 20 8 20s2-17 8-20c14-6 16 16-8 20z" fill="none" stroke="#ffc542" strokeWidth="6" /><rect x="90" y="140" width="68" height="18" rx="9" fill="#ff7a5c" /></g>
    <path d="M178 118h40M184 134h26" stroke="#101d38" strokeWidth="5" strokeLinecap="round" />{solo("sprig", 204, 58, 104)}
  </>,
};
export function GameCover({ id, color, className }: { id: GameId; color: string; className?: string }) {
  const src = PAINTED[id];
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={1672} height={941} loading="lazy" className={`object-cover ${className ?? ""}`} />;
  return (
    <svg viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice" className={className} style={{ background: color }} aria-hidden>
      {ART[id]}
    </svg>
  );
}
