// A small cut-paper picture for each place on Paper Hill that has no photo.
// Each one shows what you do there, so the card makes sense before you can read it.

import { MonsterArt } from "./monster";
import { C } from "./pics";

const Scene = ({ bg, children }: { bg: string; children: React.ReactNode }) => (
  <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="h-28 w-full rounded-2xl transition-transform group-hover:scale-[1.03] sm:h-40" aria-hidden>
    <rect width="320" height="180" fill={bg} />
    {children}
  </svg>
);
const Bird = ({ x, y, color, wing }: { x: number; y: number; color: string; wing: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-7 20v12M7 20v12" stroke={C.orange} strokeWidth="4" strokeLinecap="round" />
    <path d="M-25 2c0-17 11-27 26-27S26-14 26 2c0 14-11 24-26 24S-25 16-25 2z" fill={color} />
    <path d="M-14 2c9-5 20 0 23 11-11 6-21 3-23-11z" fill={wing} />
    <path d="m24-6 16 6-16 7z" fill={C.orange} />
    <circle cx="12" cy="-8" r="4" fill={C.navy} />
    <circle cx="13.5" cy="-9.5" r="1.4" fill={C.white} />
  </g>
);
const Note = ({ x, y, tilt = 0 }: { x: number; y: number; tilt?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`} fill={C.navy}>
    <ellipse cx="0" cy="0" rx="6.5" ry="5" transform="rotate(-20)" />
    <path d="M4.5-1v-24l12 4v7l-8-2.5V0z" />
  </g>
);
const Cookie = ({ x, y, letter, tilt }: { x: number; y: number; letter: string; tilt: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <circle cx="0" cy="4" r="31" fill="#B98A4E" />
    <circle r="31" fill="#E9B872" />
    <circle cx="-17" cy="-15" r="4.5" fill={C.brown} />
    <circle cx="18" cy="-12" r="4" fill={C.brown} />
    <circle cx="-15" cy="17" r="4" fill={C.brown} />
    <circle cx="17" cy="16" r="4.5" fill={C.brown} />
    <text y="13" textAnchor="middle" fontSize="38" fontWeight="800" fill={C.navy}>
      {letter}
    </text>
  </g>
);
const Mini = ({ x, y, fill, mouth, brows }: { x: number; y: number; fill: string; mouth: string; brows?: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="17" fill={fill} />
    <circle cx="-6" cy="-3" r="2.4" fill={C.navy} />
    <circle cx="6" cy="-3" r="2.4" fill={C.navy} />
    {brows && <path d={brows} stroke={C.navy} strokeWidth="2.2" fill="none" strokeLinecap="round" />}
    <path d={mouth} stroke={C.navy} strokeWidth="2.6" fill="none" strokeLinecap="round" />
  </g>
);

export const SCENES: Record<string, React.ReactNode> = {
  "monster-mail": (
    <Scene bg="#CDB8E8">
      <path d="M0 146h320v34H0z" fill="#A98BD0" />
      <g transform="translate(24 14) scale(.78)"><MonsterArt m={{ color: "green", eyes: "3", top: "horns", skin: "spots" }} happy className="overflow-visible" /></g>
      <g transform="translate(190 58) rotate(7)"><rect width="104" height="72" rx="8" fill={C.white} /><path d="M4 6l48 36L100 6" fill="none" stroke={C.orange} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><path d="M52 58c-14-9-12-20-4-20 3 0 4 3 4 3s1-3 4-3c8 0 10 11-4 20z" fill={C.red} /></g>
    </Scene>
  ),
  "story-train": (
    <Scene bg="#BFE6EE">
      <path d="M0 150h320v30H0z" fill={C.leaf} />
      <path d="M0 148h320" stroke={C.brown} strokeWidth="6" strokeDasharray="14 8" />
      <g fill={C.white}><circle cx="76" cy="26" r="13" /><circle cx="98" cy="16" r="10" /></g>
      <path d="M66 46h18v34H66zM80 54" fill={C.navy} /><path d="M106 48h44v82h-44z" fill="#B23A2C" /><path d="M114 58h28v24h-28z" fill={C.sky} /><path d="M48 78a10 10 0 0 1 10-10h50v62H48z" fill={C.red} /><path d="M100 40h56v10h-56z" fill={C.navy} />
      {[["#3FA7C9", 162, "1"], ["#8B6BB8", 240, "2"]].map(([fill, x, n]) => (
        <g key={n} transform={`translate(${x} 72)`}><rect width="70" height="58" rx="8" fill={String(fill)} /><rect x="8" y="8" width="54" height="40" rx="4" fill={C.white} /><text x="35" y="39" textAnchor="middle" fontSize="30" fontWeight="800" fill={C.navy}>{n}</text></g>
      ))}
      {[68, 128, 180, 214, 258, 292].map((x) => <g key={x}><circle cx={x} cy="134" r="13" fill={C.navy} /><circle cx={x} cy="134" r="5" fill={C.gold} /></g>)}
    </Scene>
  ),
  "clue-cave": (
    <Scene bg="#18214A">
      <path d="M0 0h320v44c-20 26-30-6-50 10s-34 18-52-6-44 22-66 0-40 14-62-2-60 22-90-6z" fill="#2B3A70" />
      <path d="M62 128 300 58v112z" fill="#FFD95E" opacity=".9" />
      <path d="M196 98h84M184 116h98M204 134h72" stroke={C.navy} strokeWidth="7" strokeLinecap="round" />
      <path d="M22 112h38l16-10v52l-16-10H22a8 8 0 0 1-8-8v-16a8 8 0 0 1 8-8z" fill={C.red} />
      <circle cx="42" cy="128" r="5" fill={C.white} />
    </Scene>
  ),
  "cookie-words": (
    <Scene bg="#F8DDB0">
      <path d="M0 132h320v48H0z" fill="#E7B877" />
      <rect x="22" y="58" width="276" height="96" rx="14" fill="#5B6577" />
      <rect x="30" y="64" width="260" height="80" rx="10" fill="#7C879A" />
      <Cookie x={84} y={102} letter="c" tilt={-8} />
      <Cookie x={160} y={104} letter="a" tilt={5} />
      <Cookie x={236} y={102} letter="t" tilt={-4} />
      <path d="M112 44c-8-9 8-14 0-24M160 40c-8-9 8-14 0-24M208 44c-8-9 8-14 0-24" stroke={C.white} strokeWidth="5" fill="none" strokeLinecap="round" opacity=".8" />
    </Scene>
  ),
  "pizza-party": (
    <Scene bg="#E8574A">
      <path d="M0 0h40v45H0zM80 0h40v45H80zM160 0h40v45h-40zM240 0h40v45h-40zM40 45h40v45H40zM120 45h40v45h-40zM200 45h40v45h-40zM280 45h40v45h-40zM0 90h40v45H0zM80 90h40v45H80zM160 90h40v45h-40zM240 90h40v45h-40zM40 135h40v45H40zM120 135h40v45h-40zM200 135h40v45h-40zM280 135h40v45h-40z" fill="#FBEFE0" opacity=".9" />
      <circle cx="150" cy="96" r="74" fill="#00000022" />
      <circle cx="150" cy="90" r="74" fill="#D99A55" />
      {/* Three fourths left on the plate, and one slice on its way out. */}
      <path d="M150 90V24a66 66 0 1 0 66 66z" fill="#F5C453" />
      <path d="M150 90V24M150 90h66M150 90H84M150 90v66" stroke="#C8442F" strokeWidth="3" />
      <g transform="translate(20 -18)">
        <path d="M150 90V16a74 74 0 0 1 74 74z" fill="#D99A55" />
        <path d="M150 90V24a66 66 0 0 1 66 66z" fill="#F5C453" />
        <path d="M168 60a9 8 0 0 1 18 0zM186 76a9 8 0 0 1 18 0zM164 82a9 8 0 0 1 18 0z" fill={C.brown} />
      </g>
      <path d="M112 64a9 8 0 0 1 18 0zM104 108a9 8 0 0 1 18 0zM126 132a9 8 0 0 1 18 0zM166 120a9 8 0 0 1 18 0zM120 88a9 8 0 0 1 18 0z" fill={C.brown} />
    </Scene>
  ),
  "feelings-tree": (
    <Scene bg="#F9CFDD">
      <ellipse cx="160" cy="196" rx="230" ry="50" fill={C.leaf} />
      <path d="M146 96h28l8 70h-44z" fill={C.brown} />
      <circle cx="96" cy="84" r="52" fill={C.green} />
      <circle cx="224" cy="84" r="52" fill={C.dark} />
      <circle cx="160" cy="56" r="60" fill="#79B34F" />
      <Mini x={98} y={86} fill={C.gold} mouth="M-7 5c4 6 10 6 14 0" />
      <Mini x={160} y={44} fill={C.blue} mouth="M-6 9c4-5 8-5 12 0" brows="M-10-8l7-3M10-8l-7-3" />
      <Mini x={222} y={86} fill={C.red} mouth="M-6 8h12" brows="M-10-10l8 4M10-10l-8 4" />
      <Mini x={160} y={104} fill={C.plum} mouth="M-3 8a3 3.5 0 1 0 6 0 3 3.5 0 1 0-6 0" brows="M-10-9l7-2M10-9l-7-2" />
    </Scene>
  ),
  "shape-shop": (
    <Scene bg="#BFE6D2">
      <path d="M0 0h320v30H0z" fill={C.red} />
      <path d="M0 30h40a20 16 0 0 1-40 0zM80 30h40a20 16 0 0 1-40 0zM160 30h40a20 16 0 0 1-40 0zM240 30h40a20 16 0 0 1-40 0z" fill={C.red} />
      <path d="M40 0h40v30a20 16 0 0 1-40 0zM120 0h40v30a20 16 0 0 1-40 0zM200 0h40v30a20 16 0 0 1-40 0zM280 0h40v30a20 16 0 0 1-40 0z" fill={C.white} />
      <path d="M0 150h320v30H0z" fill="#8FC9AC" />
      <g stroke={C.white} strokeWidth="4" strokeLinejoin="round">
        <path d="M106 104l27-47h54l27 47z" fill={C.red} />
        <path d="M106 104h54l27 47h-54z" fill={C.blue} />
        <path d="M160 104h54l-27 47z" fill={C.green} />
      </g>
      <path d="M34 142l22-38 22 38z" fill={C.green} stroke={C.white} strokeWidth="4" strokeLinejoin="round" transform="rotate(-12 56 123)" />
      <path d="M236 96h40l20 34h-40z" fill={C.blue} stroke={C.white} strokeWidth="4" strokeLinejoin="round" transform="rotate(14 266 113)" />
    </Scene>
  ),
  "put-it-there": (
    <Scene bg="#FBE3B5">
      <path d="M0 138h320v42H0z" fill="#D9A066" />
      <ellipse cx="150" cy="158" rx="96" ry="13" fill="#C2413A" opacity=".55" />
      <rect x="22" y="22" width="76" height="62" rx="6" fill={C.white} />
      <path d="M29 29h28v22H29zM63 29h28v22H63zM29 56h28v22H29zM63 56h28v22H63z" fill={C.sky} />
      <path d="M208 60h96v9h-96zM216 69h8v14h-8zM288 69h8v14h-8z" fill={C.brown} />
      <path d="m256 20 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill={C.gold} />
      <path d="M96 96h112v11H96zM106 107h10v44h-10zM188 107h10v44h-10z" fill={C.brown} />
      <path d="M152 70c-5-5-20-4-20 12 0 13 8 16 15 16 2 0 3-1 5-1s3 1 5 1c7 0 15-3 15-16 0-16-15-17-20-12z" fill={C.red} />
      <path d="M152 70c0-6 2-9 5-12" stroke={C.brown} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M156 62c4-6 10-7 15-5-2 6-8 8-15 5z" fill={C.green} />
      <path d="M232 112h64l-5 40h-54z" fill="#C9995E" />
      <path d="M228 106h72v10h-72z" fill="#B58246" />
      <path d="M262 106c0-14 12-22 26-18-2 8-8 14-14 18z" fill={C.orange} />
      <circle cx="279" cy="95" r="2.4" fill={C.navy} />
      <path d="M138 152c0-13 5-20 14-20s14 7 14 20z" fill={C.blue} />
      <ellipse cx="152" cy="153" rx="24" ry="5" fill={C.blue} />
    </Scene>
  ),
  "bird-band": (
    <Scene bg="#BFE7F2">
      <circle cx="276" cy="36" r="24" fill={C.gold} />
      <path d="M0 150c40-12 80-12 120 0s80 12 120 0 60-10 80-6v36H0z" fill={C.leaf} />
      <path d="M-4 118c90 12 240 12 328 0" stroke={C.brown} strokeWidth="6" fill="none" strokeLinecap="round" />
      <Bird x={52} y={90} color="#D9503F" wing="#B33B2C" />
      <Bird x={124} y={96} color="#F2B93B" wing="#D89A1E" />
      <Bird x={196} y={96} color="#5E9E4A" wing="#3F7A31" />
      <Bird x={268} y={90} color="#3FA7C9" wing="#24315E" />
      <Note x={86} y={48} tilt={-8} />
      <Note x={158} y={34} tilt={6} />
      <Note x={226} y={52} tilt={-4} />
    </Scene>
  ),
};
