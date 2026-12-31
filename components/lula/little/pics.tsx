// Everything in the elementary world is cut paper: flat shapes, a few bold
// colors, and a soft shadow under each piece. All drawn here, no image files.

import type { Mood } from "@/lib/lula/little/games";
import type { PicId } from "@/lib/lula/little/pics";

export const C = { red: "#D9503F", orange: "#E98A4B", gold: "#F2B93B", green: "#5E9E4A", leaf: "#8CBF5A", dark: "#2F5D3A", blue: "#3FA7C9", sky: "#A9DCE8", navy: "#24315E", plum: "#8B6BB8", pink: "#E88BAA", brown: "#8A5A3B", tan: "#D9B382", white: "#FFFDF5", gray: "#9AA3B2" };
const Eye = ({ x, y, r = 3.4 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill={C.navy} />;
const Pot = () => <path d="M32 68h36l-5 24H37z" fill={C.red} />;

export const ART: Record<PicId, React.ReactNode> = {
  cat: (<><path d="M22 44 26 14l18 14h12l18-14 4 30c4 26-10 42-28 42S18 70 22 44z" fill={C.orange} /><path d="M30 26l3 10 7-6zM70 26l-3 10-7-6z" fill={C.pink} /><Eye x={39} y={50} /><Eye x={61} y={50} /><path d="M46 58h8l-4 5z" fill={C.navy} /><path d="M50 63c-2 6-8 6-10 3M50 63c2 6 8 6 10 3M30 60 14 57M30 65l-15 3M70 60l16-3M70 65l15 3" stroke={C.navy} strokeWidth="2.2" fill="none" strokeLinecap="round" /></>),
  sun: (<><path d="m50 6 8 16 16-9 1 18 18 1-9 16 13 11-15 9 5 18-18 1-6 16-13-11-13 11-6-16-18-1 5-18L3 59l13-11-9-16 18-1 1-18 16 9z" fill={C.orange} /><circle cx="50" cy="51" r="25" fill={C.gold} /></>),
  hat: (<><path d="M24 64c0-30 8-46 26-46s26 16 26 46z" fill={C.red} /><path d="M25 52h50l1 12H24z" fill={C.navy} /><ellipse cx="50" cy="68" rx="44" ry="10" fill={C.red} /></>),
  bee: (<><ellipse cx="40" cy="30" rx="13" ry="19" fill={C.sky} transform="rotate(-20 40 30)" /><ellipse cx="60" cy="30" rx="13" ry="19" fill={C.sky} transform="rotate(16 60 30)" /><ellipse cx="50" cy="58" rx="34" ry="22" fill={C.gold} /><path d="M42 37c-4 12-4 30 0 42l9 1c-4-14-4-30 0-44zM61 38c-3 12-3 28 0 40l9-5c-3-10-3-20 0-30z" fill={C.navy} /><Eye x={28} y={54} /><path d="M24 64c3 4 7 4 9 2" stroke={C.navy} strokeWidth="2.4" fill="none" strokeLinecap="round" /></>),
  bus: (<><rect x="8" y="24" width="84" height="48" rx="9" fill={C.gold} /><path d="M16 32h14v16H16zM35 32h14v16H35zM54 32h14v16H54zM73 32h12v28H73z" fill={C.sky} /><path d="M8 54h62v5H8z" fill={C.navy} /><circle cx="28" cy="73" r="10" fill={C.navy} /><circle cx="72" cy="73" r="10" fill={C.navy} /><circle cx="28" cy="73" r="4" fill={C.white} /><circle cx="72" cy="73" r="4" fill={C.white} /></>),
  fish: (<><path d="M64 50 92 28v44z" fill={C.red} /><ellipse cx="42" cy="50" rx="34" ry="23" fill={C.orange} /><path d="M44 28c10 10 10 34 0 44l10-3c8-10 8-28 0-38z" fill={C.gold} /><Eye x={26} y={45} r={4} /></>),
  star: <path d="m50 8 13 27 30 4-22 21 6 30-27-15-27 15 6-30L7 39l30-4z" fill={C.gold} />,
  boat: (<><path d="M48 10v52H16z" fill={C.gold} /><path d="M53 22v40h28z" fill={C.red} /><path d="M10 66h80L78 84H24z" fill={C.brown} /><path d="M2 84c8-6 16-6 24 0s16 6 24 0 16-6 24 0 16 6 24 0v12H2z" fill={C.blue} /></>),
  tree: (<><path d="M43 58h14l4 36H39z" fill={C.brown} /><circle cx="33" cy="46" r="21" fill={C.green} /><circle cx="67" cy="46" r="21" fill={C.dark} /><circle cx="50" cy="28" r="23" fill={C.leaf} /></>),
  moon: (<><path d="M66 10a42 42 0 1 0 22 58A36 36 0 0 1 66 10z" fill={C.gold} /><path d="m76 30 3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill={C.orange} /></>),
  frog: (<><circle cx="32" cy="30" r="14" fill={C.green} /><circle cx="68" cy="30" r="14" fill={C.green} /><ellipse cx="50" cy="58" rx="38" ry="29" fill={C.green} /><ellipse cx="50" cy="68" rx="26" ry="16" fill={C.leaf} /><circle cx="32" cy="29" r="8" fill={C.white} /><circle cx="68" cy="29" r="8" fill={C.white} /><Eye x={33} y={30} r={4} /><Eye x={67} y={30} r={4} /><path d="M32 54c10 10 26 10 36 0" stroke={C.navy} strokeWidth="3" fill="none" strokeLinecap="round" /></>),
  bird: (<><path d="M18 52C18 30 34 18 54 20c18 2 28 16 28 32 0 20-14 32-32 32S18 72 18 52z" fill={C.blue} /><path d="M34 52c12-6 26 0 30 14-14 8-28 4-30-14z" fill={C.navy} /><path d="m80 42 18 7-18 8z" fill={C.orange} /><Eye x={66} y={40} r={4} /><path d="M44 84v10M56 83v11" stroke={C.orange} strokeWidth="4" strokeLinecap="round" /></>),
  house: (<><path d="M18 46h64v44H18z" fill={C.tan} /><path d="M8 50 50 12l42 38z" fill={C.red} /><path d="M42 62h16v28H42z" fill={C.navy} /><path d="M24 56h12v12H24zM64 56h12v12H64z" fill={C.sky} /></>),
  apple: (<><path d="M50 32c-8-8-34-6-34 20 0 22 14 40 26 40 4 0 5-2 8-2s4 2 8 2c12 0 26-18 26-40 0-26-26-28-34-20z" fill={C.red} /><path d="M47 32c0-10 2-16 6-22l5 3c-4 5-6 11-6 19z" fill={C.brown} /><path d="M56 22c4-10 14-12 22-10-2 10-12 14-22 10z" fill={C.green} /></>),
  flower: (<><path d="M47 54h6v40h-6z" fill={C.green} /><path d="M52 80c4-12 14-14 24-12-2 10-12 16-24 12z" fill={C.leaf} /><circle cx="50" cy="16" r="13" fill={C.pink} /><circle cx="69" cy="30" r="13" fill={C.pink} /><circle cx="62" cy="52" r="13" fill={C.pink} /><circle cx="38" cy="52" r="13" fill={C.pink} /><circle cx="31" cy="30" r="13" fill={C.pink} /><circle cx="50" cy="36" r="12" fill={C.gold} /></>),
  rocket: (<><path d="M30 56 16 78l18-2zM70 56l14 22-18-2z" fill={C.red} /><path d="M50 4c18 16 22 44 16 72H34C28 48 32 20 50 4z" fill={C.sky} /><path d="M50 4c8 7 13 16 16 26H34C37 20 42 11 50 4z" fill={C.red} /><circle cx="50" cy="46" r="9" fill={C.blue} /><path d="M40 78h20L50 98z" fill={C.gold} /></>),
  turtle: (<><ellipse cx="86" cy="54" rx="12" ry="11" fill={C.leaf} /><path d="M22 68h14v16H22zM60 68h14v16H60zM8 64l12-4v10z" fill={C.leaf} /><path d="M12 68c0-26 16-44 36-44s34 18 34 44z" fill={C.dark} /><path d="m48 32 12 9-4 15H40l-4-15z" fill={C.green} /><Eye x={89} y={51} r={2.8} /></>),
  cactus: (<><path d="M20 38c0-7 12-7 12 0v14h8V20c0-14 20-14 20 0v40h8V46c0-7 12-7 12 0v18c0 8-4 10-12 10h-8v18H40V66h-8c-8 0-12-4-12-10z" fill={C.green} /><path d="M46 26v56M54 26v56" stroke={C.leaf} strokeWidth="3" strokeLinecap="round" /><circle cx="50" cy="10" r="6" fill={C.pink} /></>),
  rainbow: (<><path d="M4 78a46 46 0 0 1 92 0z" fill={C.red} /><path d="M14 78a36 36 0 0 1 72 0z" fill={C.gold} /><path d="M24 78a26 26 0 0 1 52 0z" fill={C.blue} /><path d="M34 78a16 16 0 0 1 32 0z" fill={C.white} /></>),
  cloud: <path d="M24 76a18 18 0 0 1 0-36 26 26 0 0 1 48-8 22 22 0 0 1 4 44z" fill={C.sky} />,
  water: (<><path d="M50 6c16 22 30 36 30 54a30 30 0 0 1-60 0C20 42 34 28 50 6z" fill={C.blue} /><path d="M34 60c0 10 6 16 14 18" stroke={C.white} strokeWidth="5" fill="none" strokeLinecap="round" /></>),
  seed: (<><path d="M50 18c18 14 26 30 20 46-4 12-12 18-20 18s-16-6-20-18c-6-16 2-32 20-46z" fill={C.brown} /><path d="M50 32c6 12 6 26 0 40" stroke={C.tan} strokeWidth="5" fill="none" strokeLinecap="round" /></>),
  sprout: (<><Pot /><path d="M47 40h6v28h-6z" fill={C.green} /><path d="M50 44c-6-16-20-18-32-14 2 14 18 20 32 14zM50 40c4-18 18-22 32-18 0 14-16 22-32 18z" fill={C.leaf} /></>),
  wilt: (<><Pot /><path d="M50 68c0-22-2-30-14-34" stroke={C.brown} strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M38 34c-14 0-20 12-18 28 10-2 18-14 18-28zM48 46c12-2 20 4 24 18-12 2-22-4-24-18z" fill="#A89A4A" /></>),
  pale: (<><Pot /><path d="M50 68c2-26-2-40 4-56" stroke="#D8D79A" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M52 30c-8-10-18-10-24-6 4 8 14 12 24 6zM50 50c8-10 18-10 24-6-4 8-14 12-24 6z" fill="#E6E3AE" /></>),
  pizza: (<><path d="M8 26c26-18 58-18 84 0l-7 12c-22-14-48-14-70 0z" fill="#C98A4B" /><path d="M16 36c22-13 46-13 68 0L50 96z" fill={C.gold} /><circle cx="38" cy="45" r="8" fill={C.brown} /><circle cx="61" cy="43" r="8" fill={C.brown} /><circle cx="50" cy="66" r="8" fill={C.brown} /></>),
  cookie: (<><circle cx="50" cy="50" r="40" fill={C.tan} /><circle cx="34" cy="34" r="7" fill={C.brown} /><circle cx="62" cy="30" r="6" fill={C.brown} /><circle cx="70" cy="56" r="7" fill={C.brown} /><circle cx="44" cy="58" r="7" fill={C.brown} /><circle cx="56" cy="76" r="6" fill={C.brown} /><circle cx="26" cy="62" r="5" fill={C.brown} /></>),
  book: (<><path d="M6 24h88v58H6z" fill={C.red} /><path d="M50 26C38 16 22 16 12 20v54c10-4 26-4 38 6z" fill={C.white} /><path d="M50 26c12-10 28-10 38-6v54c-10-4-26-4-38 6z" fill={C.sky} /><path d="M20 34c8-2 16-1 22 3M20 46c8-2 16-1 22 3M20 58c8-2 16-1 22 3" stroke={C.navy} strokeWidth="3" fill="none" strokeLinecap="round" /></>),
  ladybug: (<><circle cx="50" cy="26" r="15" fill={C.navy} /><circle cx="50" cy="56" r="33" fill={C.red} /><path d="M48 24h4v65h-4z" fill={C.navy} /><circle cx="33" cy="48" r="6.5" fill={C.navy} /><circle cx="67" cy="48" r="6.5" fill={C.navy} /><circle cx="36" cy="70" r="6.5" fill={C.navy} /><circle cx="64" cy="70" r="6.5" fill={C.navy} /></>),
  whale: (<><path d="M4 50C6 28 26 20 48 22c20 2 30 12 36 22 4-8 6-14 2-22 8 4 11 9 10 15 3 0 0 0 4 0-2 10-8 16-14 17-6 16-24 24-44 24C22 78 4 68 4 50z" fill={C.blue} /><path d="M5 56c14 8 40 8 62 2-4 12-18 20-34 20C16 78 7 68 5 56z" fill={C.white} /><path d="M40 60c6 4 12 10 12 20-10-1-18-8-20-18z" fill="#2F86A6" /><Eye x={24} y={46} r={4} /><path d="M7 54c5 4 12 5 18 3" stroke={C.navy} strokeWidth="2.6" fill="none" strokeLinecap="round" /></>),
  feather: (<><path d="M22 86C14 56 30 20 78 10c4 42-20 68-52 68z" fill={C.red} /><path d="M18 92C30 62 46 38 72 18" stroke={C.gold} strokeWidth="4" fill="none" strokeLinecap="round" /></>),
  shark: (<><path d="M4 54c14-18 36-24 58-18l20 8L98 26c-2 12-3 18-8 26 5 6 6 12 6 22L80 62C58 74 22 74 4 54z" fill="#5B7FA6" /><path d="M44 36 58 12l8 26z" fill="#5B7FA6" /><path d="M8 57c18 14 46 14 66 5-6 12-54 16-66-5z" fill={C.white} /><path d="M40 62 54 84l4-20z" fill="#466A90" /><Eye x={22} y={48} r={3.6} /><path d="M12 58c6 4 12 4 17 1M36 46v12M41 45v13M46 45v12" stroke={C.navy} strokeWidth="2.6" fill="none" strokeLinecap="round" /></>),
  shell: (<><path d="M50 14c26 0 42 20 42 40L62 84H38L8 54c0-20 16-40 42-40z" fill={C.gold} /><path d="M50 18v62M32 22l12 58M68 22 56 80M17 36l24 44M83 36 59 80" stroke={C.orange} strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M36 82h28v8H36z" fill={C.orange} /></>),
  crab: (<><path d="M20 40C6 38 4 22 14 12c0 8 4 10 10 8 6 8 4 16-4 20zM80 40c14-2 16-18 6-28 0 8-4 10-10 8-6 8-4 16 4 20z" fill={C.red} /><path d="M24 64 8 72M26 72 12 84M76 64l16 8M74 72l14 12M26 46l-8-8M74 46l8-8" stroke={C.red} strokeWidth="6" strokeLinecap="round" /><ellipse cx="50" cy="60" rx="30" ry="21" fill={C.red} /><circle cx="40" cy="42" r="8" fill={C.white} /><circle cx="60" cy="42" r="8" fill={C.white} /><Eye x={41} y={43} /><Eye x={59} y={43} /><path d="M40 64c6 6 14 6 20 0" stroke={C.navy} strokeWidth="3" fill="none" strokeLinecap="round" /></>),
  key: (<><path d="M44 44h50v12h-8v12H74V56h-8v8H54v-8H44z" fill={C.gold} /><circle cx="28" cy="50" r="22" fill={C.gold} /><circle cx="28" cy="50" r="10" fill={C.brown} /></>),
  mitten: (<><path d="M30 78V34c0-26 38-26 38 0v10c2-10 20-10 18 4-2 12-14 14-18 30z" fill={C.blue} /><path d="M26 76h46v16H26z" fill={C.white} /><path d="M40 44h18M40 56h18" stroke={C.gold} strokeWidth="5" strokeLinecap="round" /></>),
  bridge: (<><path d="M2 62h96v9H2z" fill={C.brown} /><path d="M8 62 24 34l16 28zM34 62l16-28 16 28zM60 62l16-28 16 28z" fill="none" stroke={C.brown} strokeWidth="6" strokeLinejoin="round" /><path d="M22 34h56" stroke={C.brown} strokeWidth="6" strokeLinecap="round" /><path d="M8 71h10v21H8zM82 71h10v21H82z" fill={C.gray} /></>),
  moth: (<><path d="M48 46C36 14 8 14 8 34c0 16 18 22 38 18zM52 46c12-32 40-32 40-12 0 16-18 22-38 18z" fill={C.white} /><path d="M47 52C26 50 18 66 26 78c10 6 20-8 22-22zM53 52c21-2 29 14 21 26-10 6-20-8-22-22z" fill={C.tan} /><circle cx="26" cy="34" r="6" fill={C.gold} /><circle cx="74" cy="34" r="6" fill={C.gold} /><path d="M46 38h8v34l-4 6-4-6z" fill={C.brown} /><path d="M48 38 40 24M52 38l8-14" stroke={C.brown} strokeWidth="3" strokeLinecap="round" /></>),
  chest: (<><path d="M8 46C8 20 24 16 50 16s42 4 42 30z" fill={C.brown} /><path d="M8 50h84v36H8z" fill="#A86B3C" /><path d="M8 44h84v9H8z" fill={C.gold} /><path d="M42 42h16v20H42z" fill={C.gold} /><circle cx="50" cy="51" r="4" fill={C.navy} /></>),
  coral: (<><path d="M50 94V46M50 72C34 70 28 58 28 40M50 66c14-2 22-12 22-30M28 52c-8-2-12-8-12-18M72 48c8-2 12-8 12-16M50 50V18" stroke={C.pink} strokeWidth="10" fill="none" strokeLinecap="round" /></>),
  storm: (<><path d="M24 60a18 18 0 0 1 0-36 26 26 0 0 1 48-8 22 22 0 0 1 4 44z" fill={C.gray} /><path d="M26 70l-6 16M44 70l-6 16M80 70l-6 16" stroke={C.blue} strokeWidth="5" strokeLinecap="round" /><path d="M60 54 48 76h10l-6 20 20-28H60l6-14z" fill={C.gold} /></>),
  quilt: (<><path d="M8 8h84v84H8z" fill={C.navy} /><path d="M13 13h34v34H13z" fill={C.gold} /><path d="M53 13h34v34H53z" fill={C.sky} /><path d="M13 53h34v34H13z" fill={C.pink} /><path d="M53 53h34v34H53z" fill={C.leaf} /><circle cx="30" cy="30" r="10" fill={C.red} /><path d="M57 38h26l-13-20z" fill={C.red} /><path d="M65 38h10v7H65z" fill={C.brown} /><path d="M30 58l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill={C.white} /><path d="M56 70c8-10 18-10 24 0-6 10-16 10-24 0zM78 70l7-7v14z" fill={C.blue} /></>),
  cups: (<><path d="M6 20h30l-5 38H11z" fill={C.red} /><path d="M69 50h30l-6 38H74z" fill={C.blue} /><path d="M6 20h30l-1 8H7zM69 50h30l-1 8H70z" fill={C.white} /><path d="M21 58c2 42 42 50 63 30" stroke={C.navy} strokeWidth="3.5" fill="none" strokeLinecap="round" /></>),
  puppet: (<><path d="M22 30h56v62H22z" fill={C.tan} /><path d="M18 8h64v34H18z" fill={C.orange} /><path d="M18 42h64l-6 9H24z" fill={C.red} /><circle cx="37" cy="24" r="8" fill={C.white} /><circle cx="63" cy="24" r="8" fill={C.white} /><Eye x={38} y={25} r={4} /><Eye x={62} y={25} r={4} /><circle cx="50" cy="66" r="4" fill={C.navy} /><circle cx="50" cy="80" r="4" fill={C.navy} /><path d="M22 54 6 72M78 54l16 18" stroke={C.orange} strokeWidth="8" strokeLinecap="round" /></>),
  shop: (<><path d="M12 40h76v52H12z" fill={C.tan} /><path d="M20 52h34v24H20z" fill={C.sky} /><path d="M62 52h18v40H62z" fill={C.navy} /><path d="M6 14h88v16H6z" fill={C.red} /><path d="M6 30h18a9 9 0 0 1-18 0zM41 30h18a9 9 0 0 1-18 0zM76 30h18a9 9 0 0 1-18 0z" fill={C.red} /><path d="M24 14h17v16a8.5 8.5 0 0 1-17 0zM59 14h17v16a8.5 8.5 0 0 1-17 0z" fill={C.white} /><circle cx="37" cy="66" r="8" fill={C.gold} /></>),
};

/** The words next to a picture say what it is, so the picture stays quiet for screen readers unless it has a label. */
export function Pic({ id, label, className }: { id: PicId; label?: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`paper ${className ?? ""}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {ART[id]}
    </svg>
  );
}

const FILL: Record<Mood, string> = { happy: C.gold, proud: C.orange, sad: C.blue, mad: C.red, scared: C.plum, "left out": C.gray };
const INK = { stroke: C.navy, fill: "none", strokeLinecap: "round" as const };
const dots = (y: number, r = 5.2, dx = 0) => (
  <>
    <circle cx={35 + dx} cy={y} r={r} fill={C.navy} />
    <circle cx={65 + dx} cy={y} r={r} fill={C.navy} />
    <circle cx={36.8 + dx} cy={y - 1.8} r={r * 0.32} fill={C.white} />
    <circle cx={66.8 + dx} cy={y - 1.8} r={r * 0.32} fill={C.white} />
  </>
);
/** Each feeling has its own eyes, brows and mouth, so a kid who can't read yet can still tell them apart. */
const FEATURES: Record<Mood, React.ReactNode> = {
  happy: (
    <>
      {dots(46)}
      <path d="M29 60c5 17 37 17 42 0z" fill={C.navy} />
      <path d="M40 71c6-5 14-5 20 0-6 5-14 5-20 0z" fill={C.pink} />
    </>
  ),
  proud: (
    <>
      <path d="M27 49c4-8 12-8 16 0M57 49c4-8 12-8 16 0" {...INK} strokeWidth="4.5" />
      <path d="M31 61c8 12 30 12 38 0" {...INK} strokeWidth="4.5" />
      <circle cx="24" cy="62" r="6.5" fill={C.red} opacity=".45" />
      <circle cx="76" cy="62" r="6.5" fill={C.red} opacity=".45" />
      <path d="m84 4 3.4 7 7.6 1-5.6 5.3 1.4 7.7-6.8-3.7-6.8 3.7 1.4-7.7L73 12l7.6-1z" fill={C.gold} stroke={C.white} strokeWidth="1.5" />
    </>
  ),
  sad: (
    <>
      {dots(50, 4.8)}
      <path d="M27 39l14-7M73 39l-14-7" {...INK} strokeWidth="4" />
      <path d="M35 74c7-10 23-10 30 0" {...INK} strokeWidth="4.5" />
      <path d="M70 57c5 7 7 10 7 13a5.5 5.5 0 0 1-11 0c0-3 1-6 4-13z" fill={C.white} />
    </>
  ),
  mad: (
    <>
      {dots(50, 4.6)}
      <path d="M25 35l19 9M75 35l-19 9" {...INK} strokeWidth="5.5" />
      <path d="M35 74c5-6 25-6 30 0v-6H35z" fill={C.white} stroke={C.navy} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M45 68.5v5M55 68.5v5" {...INK} strokeWidth="2.5" />
    </>
  ),
  scared: (
    <>
      <circle cx="35" cy="46" r="10" fill={C.white} />
      <circle cx="65" cy="46" r="10" fill={C.white} />
      <circle cx="35" cy="47" r="3.6" fill={C.navy} />
      <circle cx="65" cy="47" r="3.6" fill={C.navy} />
      <path d="M26 31c5-5 11-6 16-3M74 31c-5-5-11-6-16-3" {...INK} strokeWidth="4" />
      <ellipse cx="50" cy="72" rx="7.5" ry="9.5" fill={C.navy} />
      <path d="M16 36c3 5 5 7 5 9.5a5 5 0 0 1-10 0c0-2.5 2-4.5 5-9.5z" fill={C.white} opacity=".9" />
    </>
  ),
  "left out": (
    <>
      <circle cx="35" cy="48" r="8.5" fill={C.white} />
      <circle cx="65" cy="48" r="8.5" fill={C.white} />
      <circle cx="39" cy="51" r="3.8" fill={C.navy} />
      <circle cx="69" cy="51" r="3.8" fill={C.navy} />
      <path d="M26 39l15-3M74 39l-15-3" {...INK} strokeWidth="4" />
      <path d="M41 73c5-3 12-3 18 0" {...INK} strokeWidth="4.5" />
    </>
  ),
};
export function Face({ mood, className }: { mood: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`paper ${className ?? ""}`} aria-hidden>
      <circle cx="50" cy="51" r="42" fill={FILL[mood]} />
      {FEATURES[mood]}
    </svg>
  );
}

/** Pip, a folded-paper robot bird. Says things out loud. */
export function Pip({ className, hop }: { className?: string; hop?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className={`paper ${hop ? "pip-hop" : ""} ${className ?? ""}`} aria-hidden>
      <path d="M46 98v14M66 98v14" stroke={C.orange} strokeWidth="6" strokeLinecap="round" />
      <path d="M56 22V8" stroke={C.navy} strokeWidth="4" strokeLinecap="round" />
      <circle cx="56" cy="8" r="6" fill={C.gold} />
      <path d="M24 34 56 18l32 16v44L56 102 24 78z" fill={C.red} />
      <path d="M56 18l32 16v44L56 102z" fill="#C2412F" />
      <path d="M24 52 4 68l22 12z" fill={C.orange} />
      <circle cx="56" cy="46" r="17" fill={C.white} />
      <circle cx="60" cy="46" r="7.5" fill={C.navy} />
      <circle cx="62.5" cy="43.5" r="2.5" fill={C.white} />
      <path d="M86 48 112 56 86 66z" fill={C.gold} />
      <path d="M40 76h30M46 84h18" stroke={C.gold} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
