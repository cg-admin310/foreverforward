// Storybook pictures, built from the same cut paper as everything else here.
// A picture is written "backdrop|thing,x,y,size|thing,x,y,size,turn" on a 400 by 240 page.

import type { PicId } from "@/lib/lula/little/pics";
import { ART } from "./pics";

const hills = (a: string, b: string) => (<><path d="M0 176c70-44 130-40 200-12s130 20 200-16v92H0z" fill={a} /><path d="M0 206c90-28 160-20 230-4s110 8 170-8v46H0z" fill={b} /></>);
const stars = [[30, 40], [88, 22], [140, 58], [196, 24], [252, 50], [310, 26], [366, 60], [60, 92], [332, 98]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" fill="#FFF3C4" />);
const cloud = (x: number, y: number, k: number, fill: string) => <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M24 76a18 18 0 0 1 0-36 26 26 0 0 1 48-8 22 22 0 0 1 4 44z" fill={fill} />;

const BACK: Record<string, [string, React.ReactNode]> = {
  day: ["#BFE6EE", <>{cloud(20, 0, 0.8, "#fff")}{cloud(290, 10, 0.9, "#fff")}{hills("#A6D27C", "#7FB95A")}</>],
  sunset: ["#F9C9A0", <><circle cx="318" cy="128" r="44" fill="#F2B93B" />{cloud(30, 6, 1, "#F4A9A0")}{hills("#8A6BA8", "#5B4A86")}</>],
  night: ["#24315E", <>{stars}{hills("#2F4A6B", "#223A55")}</>],
  clouds: ["#F6C6D2", <>{[[-10, 130, 1.5], [90, 150, 1.6], [220, 136, 1.7], [320, 150, 1.4]].map(([x, y, k]) => cloud(x, y, k, "#FFF1F4"))}{cloud(40, 0, 0.8, "#FADDE4")}</>],
  windy: ["#7C86A8", <>{[[-20, -20, 1.6], [120, -34, 1.7], [270, -20, 1.6]].map(([x, y, k]) => cloud(x, y, k, "#5C6690"))}<path d="M20 150c60-24 90 20 150-4s40-46 14-42-14 34 20 32c70-4 90-30 170-14M50 196c70-18 120 14 190-4s90-6 130 4" stroke="#C9D2E8" strokeWidth="6" fill="none" strokeLinecap="round" /></>],
  stars: ["#1B2550", <>{stars}{[[-10, 150, 1.4], [110, 164, 1.5], [250, 156, 1.6]].map(([x, y, k]) => cloud(x, y, k, "#4A5C96"))}</>],
  sea: ["#6CC6DA", <><path d="M40 0 10 240h60L90 0zM180 0l-20 240h80L230 0zM310 0l10 240h60L350 0z" fill="#8FD8E6" /><path d="M0 200c80-20 150 10 220-4s120-10 180 2v42H0z" fill="#F1D9A0" /></>],
  deep: ["#1E4A73", <><path d="M0 184c60-40 110 10 170-10s90-30 130-6 70 8 100-6v78H0z" fill="#3A3F73" /><path d="M0 214c80-20 160 6 230-6s110-4 170 0v32H0z" fill="#5A4B86" /></>],
  glow: ["#17707E", <>{[[40, 60], [90, 120], [150, 40], [210, 90], [270, 36], [330, 110], [372, 52], [24, 150], [120, 170]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#9FF0E0" />)}<path d="M0 200c80-20 150 10 220-4s120-10 180 2v42H0z" fill="#5A4B86" /></>],
  room: ["#F9E0A0", <><path d="M0 190h400v50H0z" fill="#D9A066" /><path d="M36 34h84v84H36z" fill="#BFE6EE" stroke="#fffdf5" strokeWidth="8" /></>],
  street: ["#F4D9BD", <><path d="M10 80h64v110H10zM86 50h70v140H86zM250 66h60v124h-60zM322 90h70v100h-70z" fill="#E3A98A" /><path d="M0 184h400v56H0z" fill="#8E95A8" /><path d="M20 212h50M110 212h50M200 212h50M290 212h50" stroke="#fffdf5" strokeWidth="6" strokeLinecap="round" /></>],
};

export function PaperScene({ art, className, cover }: { art: string; className?: string; /** Fill the space, trimming the sides. */ cover?: boolean }) {
  const [back, ...things] = art.split("|");
  if (back === "read") {
    const src = "/images/lula/reading/" + things[0] + "-" + things[1] + ".webp";
    return <svg viewBox="0 0 400 240" className={className} aria-hidden>
      <image href={src} width="400" height="240" preserveAspectRatio="xMidYMid meet" />
    </svg>;
  }
  const [sky, land] = BACK[back] ?? BACK.day;
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio={cover ? "xMidYMid slice" : undefined} className={className} style={{ background: sky }} aria-hidden>
      <rect width="400" height="240" fill={sky} />
      {land}
      {things.map((t, i) => {
        const [id, x, y, size, turn = "0"] = t.split(",");
        const k = Number(size) / 100;
        // A turn of "f" looks the other way.
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})${turn === "f" ? " translate(100 0) scale(-1 1)" : ` rotate(${turn} 50 50)`}`} className="paper">
            {ART[id as PicId]}
          </g>
        );
      })}
    </svg>
  );
}
