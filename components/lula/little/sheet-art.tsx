// The workbook pages, drawn to fit one sheet of paper.

import type { Band, Sheet } from "@/lib/lula/little/activities";
import { maze, numbers, patterns, robotTrip, secret, traceWords, wordHunt } from "@/lib/lula/little/sheets";
import type { PicId } from "@/lib/lula/little/pics";
import { cn } from "@/lib/utils";
import { LittlesMark } from "../logos";
import { Pic } from "./pics";

const INK = "#101d38";
const box = "inline-flex items-center justify-center rounded-lg border-[3px] border-[#101d38]";
/** An answer: blank until somebody asks to see it. */
const Blank = ({ children, show, className }: { children: React.ReactNode; show: boolean; className?: string }) => <span className={cn(box, "h-14 min-w-16 px-2 text-2xl font-bold", className)}>{show && <span className="text-[#1c7a45]">{children}</span>}</span>;
const Many = ({ pic, n, className }: { pic: PicId; n: number; className?: string }) => <span className="flex flex-wrap gap-1">{Array.from({ length: n }, (_, i) => <Pic key={i} id={pic} className={cn("h-10 w-10", className)} />)}</span>;

function MazeArt({ seed, band, show }: Props) {
  const m = maze(seed, band);
  const lines = [`M1 0H${m.n}V${m.n - 1}M0 1V${m.n}`];
  for (let i = 0; i < m.n * m.n; i++) {
    const [x, y] = [i % m.n, Math.floor(i / m.n)];
    if (m.right[i] && i < m.n * m.n - 1) lines.push(`M${x + 1} ${y}v1`);
    if (m.down[i]) lines.push(`M${x} ${y + 1}h1`);
  }
  return (
    <div className="mx-auto flex max-w-[36rem] flex-col items-start">
      <span className="flex items-center gap-2 text-xl font-bold"><Pic id="turtle" className="h-16 w-16" /> Start</span>
      <svg viewBox={`-0.1 -0.1 ${m.n + 0.2} ${m.n + 0.2}`} className="w-full" role="img" aria-label="A maze. The start is the top left corner, and the end is the bottom right.">
        <path d={lines.join("")} stroke={INK} strokeWidth={band === "k2" ? 0.1 : 0.13} strokeLinecap="round" fill="none" />
        {show && <polyline points={m.path.map((p) => `${(p % m.n) + 0.5},${Math.floor(p / m.n) + 0.5}`).join(" ")} fill="none" stroke="#2f9e57" strokeWidth="0.22" strokeLinejoin="round" strokeLinecap="round" />}
      </svg>
      <span className="ml-auto flex items-center gap-2 text-xl font-bold">Home <Pic id="water" className="h-16 w-16" /></span>
    </div>
  );
}
function HuntArt({ seed, band, show }: Props) {
  const h = wordHunt(seed, band);
  return (
    <div className="mx-auto max-w-[36rem]">
      <div className="grid rounded-2xl border-[3px] border-[#101d38] p-2" style={{ gridTemplateColumns: `repeat(${h.n}, 1fr)` }}>
        {h.grid.map((c, i) => (
          <span key={i} className={cn("flex aspect-square items-center justify-center font-bold", band === "k2" ? "text-3xl sm:text-4xl" : "text-xl sm:text-3xl", show && h.found.has(i) && "rounded-full bg-[#bfe8a6]")}>{c}</span>
        ))}
      </div>
      <ul className="mt-5 grid grid-cols-3 gap-x-6 gap-y-2 text-xl font-bold sm:text-2xl">
        {h.words.map((w) => <li key={w} className="flex items-center gap-2"><span className="h-6 w-6 shrink-0 rounded border-[3px] border-[#101d38]" />{w}</li>)}
      </ul>
    </div>
  );
}
function NumbersArt({ seed, band, show }: Props) {
  return (
    <ol className="grid gap-5">
      {numbers(seed, band).map((q, i) => (
        <li key={i} className="flex min-h-24 items-center gap-4 border-b-2 border-dashed border-[#c9b98f] pb-4">
          <span className="text-xl font-bold">{i + 1}.</span>
          <span className="flex-1">
            {q.kind === "count" && <Many pic={q.pic} n={q.a} />}
            {q.kind === "add" && <span className="flex flex-wrap items-center gap-3"><Many pic={q.pic} n={q.a} /><b className="text-3xl">+</b><Many pic={q.pic} n={q.b} /></span>}
            {q.kind === "times" && <span className="flex flex-wrap items-center gap-x-6 gap-y-2"><span className="grid gap-0.5">{Array.from({ length: q.a }, (_, k) => <Many key={k} pic={q.pic} n={q.b} className="h-6 w-6" />)}</span><span className="text-2xl font-bold">{q.a} rows of {q.b}</span></span>}
            {q.kind === "share" && <span className="flex items-center gap-4 text-xl font-bold leading-snug sm:text-2xl"><Pic id={q.pic} className="h-14 w-14 shrink-0" />Share {q.a} with {q.b} friends. How many does each one get?</span>}
          </span>
          <Blank show={show}>{q.answer}</Blank>
        </li>
      ))}
    </ol>
  );
}
function NextArt({ seed, band, show }: Props) {
  const one = (x: PicId | number) => (typeof x === "number" ? <span className="text-2xl font-bold sm:text-4xl">{x}</span> : <Pic id={x} className="h-10 w-10 sm:h-16 sm:w-16" />);
  return (
    <ol className="grid gap-6">
      {patterns(seed, band).map((p, i) => (
        <li key={i} className="flex flex-wrap items-center gap-3 border-b-2 border-dashed border-[#c9b98f] pb-5 sm:gap-4">
          {p.seen.map((x, k) => <span key={k}>{one(x)}</span>)}
          {p.next.map((x, k) => <span key={`n${k}`} className={cn(box, "h-14 w-14 sm:h-20 sm:w-20")}>{show && one(x)}</span>)}
        </li>
      ))}
    </ol>
  );
}
const ARROW = ["M50 84V20M24 44l26-26 26 26", "M16 50h64M56 24l26 26-26 26", "M50 16v64M24 56l26 26 26-26", "M84 50H20M44 24 18 50l26 26"];
const WAY = ["up", "right", "down", "left"];
const Arrow = ({ d, className }: { d: number; className?: string }) => <svg viewBox="0 0 100 100" className={className} role="img" aria-label={WAY[d]}><path d={ARROW[d]} stroke="currentColor" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>;
function RobotArt({ seed, band, show }: Props) {
  const t = robotTrip(seed, band);
  return (
    <div className="mx-auto max-w-[34rem]">
      <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xl font-bold">
        {WAY.map((w, d) => <span key={w} className="flex items-center gap-1.5"><Arrow d={d} className="h-8 w-8" />{w}</span>)}
      </p>
      <div className="mt-4 grid border-[3px] border-[#101d38]" style={{ gridTemplateColumns: `repeat(${t.n}, 1fr)` }}>
        {Array.from({ length: t.n * t.n }, (_, i) => (
          <span key={i} className="flex aspect-square items-center justify-center border border-[#101d38]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i === t.start ? <img src="/images/lula/solo/sprig.webp" alt="Sprig starts here" className="w-[84%]" /> : i === t.goal ? <Pic id="flower" label="The flower" className="w-[80%]" /> : t.rocks.includes(i) ? <svg viewBox="0 0 100 100" className="w-[84%]" role="img" aria-label="A rock"><path d="M10 78 24 40l26-18 28 16 14 40z" fill="#9AA3B2" stroke={INK} strokeWidth="5" strokeLinejoin="round" /></svg> : null}
          </span>
        ))}
      </div>
      <p className="mt-5 text-xl font-bold">Get Sprig to the flower. Draw one arrow in each box.</p>
      <p className="mt-3 flex flex-wrap gap-2">
        {Array.from({ length: t.steps.length + 2 }, (_, i) => <span key={i} className={cn(box, "h-12 w-12 text-[#1c7a45]")}>{show && t.steps[i] !== undefined && <Arrow d={t.steps[i]} className="h-9 w-9" />}</span>)}
      </p>
    </div>
  );
}
function TraceArt({ seed }: Props) {
  return (
    <ul className="grid gap-6">
      {traceWords(seed).map(([w, pic]) => (
        <li key={w} className="flex items-center gap-5">
          <Pic id={pic} className="h-24 w-24 shrink-0" />
          <svg viewBox="0 0 520 190" preserveAspectRatio="xMinYMid meet" className="min-w-0 flex-1 print:max-h-[42mm]" role="img" aria-label={`Trace the word ${w}, then write it on the line`}>
            <path d="M0 84h520M0 184h520" stroke={INK} strokeWidth="2" />
            <path d="M0 47h520M0 147h520" stroke="#9AA3B2" strokeWidth="2" strokeDasharray="8 8" />
            <text x="6" y="84" fontSize="86" fontFamily="var(--font-little)" letterSpacing="14" fill="none" stroke={INK} strokeWidth="1.8" strokeDasharray="5 4">{w}</text>
          </svg>
        </li>
      ))}
    </ul>
  );
}
function CodeArt({ seed, show }: Props) {
  const s = secret(seed);
  const num = new Map<string, number>(s.key);
  return (
    <div>
      <p className="text-xl font-bold">The key</p>
      <ul className="mt-2 grid grid-cols-7 gap-1.5 sm:grid-cols-9">
        {s.key.map(([l, n]) => <li key={l} className="rounded-lg border-2 border-[#101d38] py-1 text-center text-xl font-bold leading-tight">{l}<span className="block text-base">{n}</span></li>)}
      </ul>
      <p className="mt-8 text-xl font-bold">The message</p>
      <p className="mt-3 flex flex-wrap gap-x-8 gap-y-5">
        {s.text.split(" ").map((w, i) => (
          <span key={i} className="flex gap-1.5">
            {[...w].map((l, k) => <span key={k} className="text-center text-xl font-bold"><Blank show={show} className="flex h-12 !min-w-0 w-10 px-0">{l}</Blank>{num.get(l)}</span>)}
          </span>
        ))}
      </p>
      <p className="mt-9 text-xl font-bold">Now write your own secret message with the same key. Give it to a friend.</p>
      {[0, 1].map((i) => <span key={i} className="mt-11 block border-b-2 border-[#101d38]" />)}
    </div>
  );
}
const Lines = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <span key={i} className="block h-12 border-b-2 border-[#101d38]" />)}</>;
function StoryArt({ band }: Props) {
  return (
    <div>
      <p className="flex items-end gap-3 text-xl font-bold">My title <span className="flex-1 border-b-2 border-[#101d38]" /></p>
      <span className={cn("mt-5 block rounded-2xl border-[3px] border-[#101d38]", band === "k2" ? "h-[26rem]" : "h-72")} />
      <Lines n={band === "k2" ? 4 : 8} />
      <p className="mt-5 text-lg font-bold">{band === "k2" ? "Who is in it? What goes wrong? How does it end?" : "Who is in it? What do they want? What gets in the way? What changes?"}</p>
    </div>
  );
}
function SoloArt() {
  return (
    <div>
      <SoloLines className="mx-auto w-full max-w-md" blank />
      <p className="mt-2 text-lg font-bold">Draw the eye, the ears and the color. Then answer these.</p>
      {["Its name is", "It is really good at", "It gets scared of", "It would help my family by"].map((q) => <p key={q} className="mt-6 flex items-end gap-3 text-xl font-bold">{q} <span className="flex-1 border-b-2 border-[#101d38]" /></p>)}
    </div>
  );
}
function PlantArt() {
  return (
    <div>
      <p className="text-lg font-bold leading-snug">Put a dry bean on a wet paper towel, inside a sandwich bag. Tape the bag to a window. Keep the towel damp, and draw what you see.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {[1, 2, 3, 4, 5, 6, 7].map((d) => <span key={d} className="flex h-40 flex-col rounded-xl border-[3px] border-[#101d38] p-2.5 text-lg font-bold">Day {d}<span className="mt-auto text-base">How tall? ________</span></span>)}
        <span className="flex h-40 flex-col justify-center rounded-xl bg-[#e4f3d3] p-3 text-lg font-bold leading-snug">What came out first? What do you think comes next?</span>
      </div>
    </div>
  );
}
/** A SOLO to color. Blank has no face, so somebody can draw one. */
export function SoloLines({ className, blank }: { className?: string; blank?: boolean }) {
  return (
    <svg viewBox="0 0 400 330" className={className} role="img" aria-label="A SOLO, ready to color">
      <g fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round">
        {!blank && <><path d="M150 96C112 60 108 20 126 10c22-8 52 34 56 76z" /><path d="M250 96c38-36 42-76 24-86-22-8-52 34-56 76z" /></>}
        <path d="M34 208c0-26 14-44 36-44s36 18 36 44zM294 208c0-26 14-44 36-44s36 18 36 44z" />
        <path d="M32 208h76l-6 26H38zM292 208h76l-6 26h-64z" />
        <circle cx="200" cy="200" r="116" />
        <circle cx="200" cy="206" r="90" />
        <circle cx="200" cy="206" r="76" />
        {!blank && <><circle cx="200" cy="206" r="34" /><circle cx="200" cy="206" r="17" /></>}
      </g>
    </svg>
  );
}

interface Props { seed: number; band: Band; show: boolean }
const ART: Record<string, React.ComponentType<Props>> = { maze: MazeArt, "word-hunt": HuntArt, numbers: NumbersArt, next: NextArt, robot: RobotArt, trace: TraceArt, code: CodeArt, story: StoryArt, solo: SoloArt, plant: PlantArt };
export function SheetPaper({ sheet, ...p }: { sheet: Sheet } & Props) {
  const Art = ART[sheet.id];
  return (
    <article className="work-sheet">
      <header className="mb-6 flex items-end gap-4 border-b-4 border-[#101d38] pb-3">
        <Pic id={sheet.pic} className="h-14 w-14 shrink-0" />
        <div className="flex-1">
          <h2 className="text-3xl leading-none sm:text-4xl">{sheet.name}</h2>
          <p className="mt-1 text-lg">{sheet.line}</p>
        </div>
        <p className="hidden w-56 items-end gap-2 text-lg font-bold sm:flex">Name <span className="flex-1 border-b-2 border-[#101d38]" /></p>
      </header>
      <Art {...p} />
      <footer className="mt-8 flex items-center gap-2 text-sm">
        <LittlesMark className="h-8 w-8 shrink-0" />
        <span>LULA Littles. {p.band === "k2" ? "K–2" : "Grades 3–5"}. Free at 4everforward.net/lula/little{!sheet.still && `. Page ${p.seed}`}</span>
      </footer>
    </article>
  );
}
