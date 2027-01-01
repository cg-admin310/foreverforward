// The monsters of Monster Mail, cut from paper. Anything not picked yet is left off.

import type { Monster } from "@/lib/lula/little/reading-games";
import { C } from "./pics";

export const SKINS: Record<string, [body: string, dark: string]> = { red: ["#E2604F", "#B23A2C"], blue: ["#4BA9DB", "#2676A6"], green: ["#7DB84C", "#4E8730"], yellow: ["#F6CC4A", "#C9921B"], purple: ["#9A78C9", "#6C4B9E"] };
const EYES: Record<string, [number, number][]> = { "1": [[100, 96]], "2": [[78, 96], [122, 96]], "3": [[62, 100], [100, 84], [138, 100]] };
const BODY = "M100 44c44 0 64 34 64 78 0 40-22 62-64 62s-64-22-64-62c0-44 20-78 64-78z";

export function MonsterArt({ m, happy, className, label }: { m: Monster; happy?: boolean; className?: string; label?: string }) {
  const [body, dark] = SKINS[m.color ?? ""] ?? ["#E4DCC8", "#B9A98A"];
  return (
    <svg viewBox="0 0 200 212" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {m.wings === "wings" && [1, -1].map((s) => (
        <g key={s} transform={s < 0 ? "translate(200 0) scale(-1 1)" : undefined}>
          <path d="M150 96c10-34 34-44 46-38-2 12-6 16-2 26-8 2-8 8-6 18-8 0-10 8-10 16-12-4-22-8-28-22z" fill={C.sky} stroke={C.blue} strokeWidth="4" strokeLinejoin="round" />
        </g>
      ))}
      <path d="M72 176v20M128 176v20" stroke={dark} strokeWidth="16" strokeLinecap="round" />
      <path d={happy ? "M44 126C24 116 14 96 16 80M156 126c20-10 30-30 28-46" : "M44 128c-14 6-22 18-22 32M156 128c14 6 22 18 22 32"} stroke={dark} strokeWidth="14" fill="none" strokeLinecap="round" />
      {m.top === "horns" && <path d="M66 58C48 48 44 30 50 14c14 6 28 16 34 32zM134 58c18-10 22-28 16-44-14 6-28 16-34 32z" fill={C.white} stroke="#C9B98F" strokeWidth="4" strokeLinejoin="round" />}
      <path d={BODY} fill={body} stroke={m.color ? "none" : dark} strokeWidth="4" strokeDasharray="10 9" />
      {m.skin === "stripes" && <path d="M38 130c14 8 26 8 34 2M36 152c18 10 32 8 42 0M50 172c12 4 24 2 32-4M162 130c-14 8-26 8-34 2M164 152c-18 10-32 8-42 0M150 172c-12 4-24 2-32-4" stroke={dark} strokeWidth="9" fill="none" strokeLinecap="round" />}
      {m.skin === "spots" && <g fill={dark}><circle cx="56" cy="136" r="9" /><circle cx="74" cy="160" r="7" /><circle cx="142" cy="138" r="9" /><circle cx="126" cy="164" r="8" /><circle cx="100" cy="170" r="6" /><circle cx="66" cy="68" r="7" /><circle cx="136" cy="70" r="6" /></g>}
      {(EYES[m.eyes ?? ""] ?? []).map(([x, y]) => {
        const r = m.eyes === "1" ? 25 : 17;
        return <g key={x}><circle cx={x} cy={y} r={r} fill={C.white} /><circle cx={x} cy={y + 2} r={r * 0.5} fill={C.navy} /><circle cx={x + r * 0.2} cy={y - r * 0.16} r={r * 0.16} fill={C.white} /></g>;
      })}
      {m.eyes && (happy ? <path d="M76 130h48c0 18-10 26-24 26s-24-8-24-26z" fill={C.navy} /> : <path d="M80 134c10 10 30 10 40 0" stroke={C.navy} strokeWidth="5" fill="none" strokeLinecap="round" />)}
      {m.eyes && happy && <path d="M84 130h10v8H84zM106 130h10v8h-10z" fill={C.white} />}
      {m.top === "hat" && <g><path d="M58 58c0-32 18-46 42-46s42 14 42 46z" fill={C.red} /><path d="M100 12v46M78 18c-4 12-6 26-6 40M122 18c4 12 6 26 6 40" stroke="#B23A2C" strokeWidth="4" /><rect x="50" y="50" width="100" height="16" rx="8" fill={C.white} /><circle cx="100" cy="11" r="10" fill={C.white} /></g>}
      {m.top === "bow" && <g fill={C.pink} stroke="#B9527A" strokeWidth="4" strokeLinejoin="round"><path d="M100 38 60 16v44zM100 38l40-22v44z" /><circle cx="100" cy="38" r="10" /></g>}
    </svg>
  );
}
