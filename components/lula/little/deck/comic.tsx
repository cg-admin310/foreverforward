"use client";

// The comic maker. Four panels: pick a place, drop people in, give them
// something to say. It's kept on this device and never sent anywhere.

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, FlipHorizontal2, MessageCircle, Minus, Plus, Printer, Shuffle, Square, Trash2, Cloud } from "lucide-react";
import { COMIC_KEY, DECK } from "@/lib/lula/little/deck/deck";
import { award, doneOnce } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { deviceList } from "./device";
import { Listen } from "./frame";

const PLACES: { id: string; name: string; src: string; at?: string }[] = [
  { id: "street", name: "Our street", src: "deck/bg-street" },
  { id: "lab", name: "Workshop", src: "deck/bg-lab" },
  { id: "bedroom", name: "Bedroom", src: "deck/bg-bedroom" },
  { id: "radio", name: "Radio station", src: "deck/bg-radio" },
  { id: "racks", name: "Data center", src: "deck/bg-datacenter" },
  { id: "roof", name: "Rooftop farm", src: "deck/bg-rooftop-farm" },
  { id: "plaza", name: "City at sunset", src: "center-plaza" },
  { id: "day", name: "Park", src: "campus-day" },
  { id: "air", name: "Up high", src: "campus-aerial" },
  { id: "arcade", name: "Arcade", src: "arcade-hall" },
  { id: "tram", name: "Tram stop", src: "tram-stop" },
  { id: "farm", name: "Solar gardens", src: "solar-gardens" },
  { id: "pond", name: "Pond", src: "paper-pond" },
  { id: "space", name: "Space", src: "tessel-orbit" },
];
const PEOPLE: { id: string; name: string; src: string; r: number; tall: number }[] = [
  ...(["zai", "nari", "omarian", "kairon"] as const).flatMap((k) => {
    const name = k[0].toUpperCase() + k.slice(1);
    const r = { zai: [350 / 1000, 535 / 1180, 535 / 1180, 347 / 1000], nari: [381 / 1000, 631 / 1166, 631 / 1166, 318 / 1000], omarian: [363 / 1000, 758 / 1238, 758 / 1238, 320 / 1000], kairon: [414 / 1000, 577 / 1248, 577 / 1248, 344 / 1000] }[k];
    return [
      { id: `${k}-front`, name, src: `players/${k}-front`, r: r[0], tall: 74 },
      { id: `${k}-action`, name: `${name} jumping`, src: `players/${k}-action`, r: r[1], tall: 74 },
      { id: `${k}-action-armor`, name: `${name} in armor`, src: `players/${k}-action-armor`, r: r[2], tall: 74 },
      { id: `${k}-back`, name: `${name} from behind`, src: `players/${k}-back`, r: r[3], tall: 74 },
    ];
  }),
  { id: "pip", name: "Pip", src: "solo/pip", r: 397 / 420, tall: 34 },
  { id: "echo", name: "Echo", src: "solo/echo", r: 420 / 318, tall: 28 },
  { id: "skim", name: "Skim", src: "solo/skim", r: 420 / 343, tall: 30 },
  { id: "sprig", name: "Sprig", src: "solo/sprig", r: 420 / 397, tall: 34 },
];
type Kind = "say" | "think" | "box";
interface Thing { what: string; x: number; y: number; k: number; flip?: boolean; text?: string }
interface Panel { place: string; things: Thing[] }
interface Comic { title: string; panels: Panel[] }
const TALK: Kind[] = ["say", "think", "box"];
const isTalk = (w: string): w is Kind => (TALK as string[]).includes(w);
const MOST = 8;
const BLANK: Comic = { title: "", panels: ["street", "lab", "racks", "roof"].map((place) => ({ place, things: [] })) };
const ok = (v: unknown): v is Comic => {
  const c = v as Comic;
  return !!c && typeof c.title === "string" && Array.isArray(c.panels) && c.panels.length === 4 && c.panels.every((p) => PLACES.some((x) => x.id === p?.place) && Array.isArray(p.things) && p.things.every((t) => (isTalk(t?.what) || PEOPLE.some((q) => q.id === t?.what)) && [t.x, t.y, t.k].every(Number.isFinite)));
};
const kept = deviceList<Comic>("lula:deck:comic", ok, 1);
const IDEAS = [
  "Somebody finds a door that wasn't there yesterday.",
  "The robot learns a joke and won't stop telling it.",
  "Everything in the city floats up one foot. Why?",
  "Two friends both think they broke it. Neither one did.",
  "The last tram leaves, and somebody's still at the arcade.",
  "A message comes from space. It's a pizza order.",
  "They switch jobs for a day. It does not go well.",
  "The bravest one is scared of something small.",
];
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export function ComicMaker() {
  const saved = useSyncExternalStore(kept.subscribe, kept.get, kept.none);
  const comic = saved[0] ?? BLANK;
  const [at, setAt] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [tab, setTab] = useState<"people" | "place">("people");
  const [idea, setIdea] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const save = (c: Comic) => kept.set([c]);
  const panel = comic.panels[at];
  const setPanel = (p: Panel) => save({ ...comic, panels: comic.panels.map((o, i) => (i === at ? p : o)) });
  const setThing = (i: number, t: Partial<Thing>) => setPanel({ ...panel, things: panel.things.map((o, k) => (k === i ? { ...o, ...t } : o)) });
  const thing = sel === null ? undefined : panel.things[sel];
  function add(t: Thing) {
    if (panel.things.length >= MOST) return setNote("This panel is full. Take something out first.");
    sfx.tick();
    setNote("");
    setPanel({ ...panel, things: [...panel.things, t] });
    setSel(panel.things.length);
  }
  const used = comic.panels.filter((p) => p.things.length).length;
  const ready = used === 4 && comic.panels.some((p) => p.things.some((t) => t.text?.trim()));
  return (
    <div className="deck activity-room" style={{ ["--c" as string]: "#ff9d76" }}>
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-6">
        <div className="print:hidden">
          <div className="flex flex-wrap items-center gap-4">
            <Link href={`${DECK}/games#comic`} className="deck-round" aria-label="Back to Play and make"><ArrowLeft className="h-5 w-5" aria-hidden /></Link>
            <h1 className="text-3xl sm:text-5xl">Comic studio</h1>
            <button type="button" className="deck-btn deck-btn-line ml-auto !min-h-12 !text-base" onClick={() => setIdea((i) => ((i ?? Math.floor(Math.random() * IDEAS.length)) + 1) % IDEAS.length)}><Shuffle className="h-5 w-5" aria-hidden /> Give me an idea</button>
          </div>
          {idea !== null && <p className="lula-pop mt-4 flex max-w-3xl items-center gap-3 rounded-2xl bg-[var(--c)] px-5 py-3 text-xl font-semibold text-[#101d38]" role="status"><span className="flex-1">{IDEAS[idea]}</span><Listen text={IDEAS[idea]} /></p>}
        </div>
        <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <label className="block print:hidden">
              <span className="sr-only">Title of your comic</span>
              <input value={comic.title} maxLength={40} autoComplete="off" onChange={(e) => save({ ...comic, title: e.target.value })} placeholder="Name your comic" className="deck-input w-full font-[family-name:var(--font-pop)] !text-2xl font-bold" />
            </label>
            <p className="hidden text-center font-[family-name:var(--font-pop)] text-4xl font-bold text-black print:block">{comic.title}</p>
            <div className="mt-4 grid grid-cols-4 gap-2 sm:hidden print:hidden" role="group" aria-label="Panels">
              {comic.panels.map((p, i) => (
                <button key={i} type="button" aria-pressed={i === at} aria-label={`Panel ${i + 1}${p.things.length ? "" : ", empty"}`} onClick={() => (setSel(null), setAt(i))} className={cn("bot-add justify-center", i === at && "is-picked")}>{i + 1}</button>
              ))}
            </div>
            <div className="comic-page mt-4">
              {comic.panels.map((p, i) => (
                <PanelView key={i} n={i} p={p} open={i === at} sel={i === at ? sel : null} onOpen={() => (i !== at && setSel(null), setAt(i))} onPick={(k) => (setAt(i), setSel(k))} onMove={(k, x, y) => i === at && setThing(k, { x, y })} />
              ))}
            </div>
          </div>
          <div className="rounded-3xl bg-[#1a2752] p-4 sm:p-5 lg:sticky lg:top-20 print:hidden">
            <p className="text-xl font-bold">Panel {at + 1}</p>
            {thing ? (
              <div className="mt-3 rounded-2xl bg-[#0a1230] p-4">
                {thing.text !== undefined && (
                  <label className="block text-lg font-semibold">
                    {thing.what === "box" ? "What's happening?" : thing.what === "think" ? "What are they thinking?" : "What do they say?"}
                    <textarea value={thing.text} maxLength={90} rows={2} onChange={(e) => setThing(sel!, { text: e.target.value })} className="deck-input mt-1 block w-full !py-2" />
                  </label>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="deck-round" aria-label="Smaller" onClick={() => setThing(sel!, { k: clamp(thing.k - 0.15, 0.4, 2) })}><Minus className="h-5 w-5" aria-hidden /></button>
                  <button type="button" className="deck-round" aria-label="Bigger" onClick={() => setThing(sel!, { k: clamp(thing.k + 0.15, 0.4, 2) })}><Plus className="h-5 w-5" aria-hidden /></button>
                  <button type="button" className="deck-round" aria-label="Turn around" hidden={thing.what === "box"} onClick={() => setThing(sel!, { flip: !thing.flip })}><FlipHorizontal2 className="h-5 w-5" aria-hidden /></button>
                  <button type="button" className="deck-round" aria-label="Take it out" onClick={() => (setPanel({ ...panel, things: panel.things.filter((_, k) => k !== sel) }), setSel(null))}><Trash2 className="h-5 w-5" aria-hidden /></button>
                  <button type="button" className="deck-btn !min-h-11 !text-base" onClick={() => setSel(null)}>Done</button>
                </div>
              </div>
            ) : (
              <p className="mt-1 text-lg text-[#cfd8f5]">Add something. Then drag it where you want it.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="bot-add" onClick={() => add({ what: "say", x: 30, y: 18, k: 1, text: "" })}><MessageCircle className="h-5 w-5" aria-hidden /> Talk</button>
              <button type="button" className="bot-add" onClick={() => add({ what: "think", x: 70, y: 18, k: 1, text: "" })}><Cloud className="h-5 w-5" aria-hidden /> Think</button>
              <button type="button" className="bot-add" onClick={() => add({ what: "box", x: 50, y: 10, k: 1, text: "" })}><Square className="h-5 w-5" aria-hidden /> Caption</button>
            </div>
            {note && <p role="alert" className="mt-3 text-lg font-semibold text-[#ffc542]">{note}</p>}
            <div className="mt-5 flex gap-2" role="group" aria-label="What to add">
              <button type="button" aria-pressed={tab === "people"} onClick={() => setTab("people")} className={cn("bot-add", tab === "people" && "is-picked")}>Characters</button>
              <button type="button" aria-pressed={tab === "place"} onClick={() => setTab("place")} className={cn("bot-add", tab === "place" && "is-picked")}>Places</button>
            </div>
            {tab === "people" ? (
              <ul className="mt-3 grid max-h-80 grid-cols-4 gap-2 overflow-y-auto pr-1">
                {PEOPLE.map((q) => (
                  <li key={q.id}>
                    <button type="button" aria-label={`Add ${q.name}`} onClick={() => add({ what: q.id, x: 25 + ((panel.things.length * 23) % 55), y: q.tall > 50 ? 60 : 55, k: 1 })} className="flex h-24 w-full items-center justify-center rounded-xl bg-[#2c3f86] p-1.5 hover:bg-[#3a51a6]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/images/lula/${q.src}.webp`} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {PLACES.map((q) => (
                  <li key={q.id}>
                    <button type="button" aria-pressed={panel.place === q.id} onClick={() => (sfx.tick(), setPanel({ ...panel, place: q.id }))} className={cn("w-full overflow-hidden rounded-xl bg-[#2c3f86] pb-1.5 text-base font-semibold", panel.place === q.id && "ring-4 ring-[var(--c)]")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/images/lula/${q.src}.webp`} alt="" loading="lazy" className="mb-1.5 aspect-video w-full object-cover" />
                      {q.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            className="deck-btn"
            disabled={!ready}
            onClick={() => {
              setSel(null);
              if (doneOnce(COMIC_KEY)) award("words", 40, { title: "Comic maker", skill: "Writing" });
              sfx.win();
              setNote("");
              // Lets the blue outline go away first.
              setTimeout(() => window.print(), 60);
            }}
          >
            <Printer className="h-5 w-5" aria-hidden /> Finish and print
          </button>
          <button type="button" className="deck-btn deck-btn-line" onClick={() => window.confirm("Erase this comic and start a new one?") && (kept.set([]), setSel(null), setAt(0))}>New comic</button>
          <p className="text-lg text-[#cfd8f5]">{ready ? "It saves itself on this device." : "Put something in all four panels and add some words. Then you can print it."}</p>
        </div>
      </div>
    </div>
  );
}

function PanelView({ n, p, open, sel, onOpen, onPick, onMove }: { n: number; p: Panel; open: boolean; sel: number | null; onOpen: () => void; onPick: (k: number) => void; onMove: (k: number, x: number, y: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ k: number; dx: number; dy: number } | null>(null);
  const place = PLACES.find((x) => x.id === p.place)!;
  const at = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  useEffect(() => {
    const stop = () => (drag.current = null);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);
  return (
    <div
      ref={box}
      className={cn("comic-panel", open && "is-open")}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const q = at(e);
        onMove(d.k, clamp(q.x - d.dx, 0, 100), clamp(q.y - d.dy, 0, 100));
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/lula/${place.src}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      <button type="button" className="absolute inset-0" aria-label={`Work on panel ${n + 1}: ${place.name}`} aria-pressed={open} onClick={onOpen} />
      {p.things.map((t, k) => {
        const who = PEOPLE.find((q) => q.id === t.what);
        return (
          <button
            key={k}
            type="button"
            aria-label={`${who?.name ?? (t.text || "Empty words")}. Use the arrow keys to move.`}
            aria-pressed={sel === k}
            className={cn("comic-thing", isTalk(t.what) && `comic-${t.what}`, sel === k && "is-on")}
            style={{ left: `${t.x}%`, top: `${t.y}%`, ...(who ? { height: `${who.tall * t.k}%`, aspectRatio: who.r } : { fontSize: `${3.7 * t.k}cqw` }), zIndex: who ? 1 : 2 }}
            onPointerDown={(e) => {
              const q = at(e);
              onPick(k);
              drag.current = { k, dx: q.x - t.x, dy: q.y - t.y };
              // Lets a finger drag past the edge of the thing.
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            }}
            onKeyDown={(e) => {
              const step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
              if (!step) return;
              e.preventDefault();
              onPick(k);
              onMove(k, clamp(t.x + step[0], 0, 100), clamp(t.y + step[1], 0, 100));
            }}
          >
            {who ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/images/lula/${who.src}.webp`} alt="" draggable={false} className="h-full w-full" style={{ transform: t.flip ? "scaleX(-1)" : undefined }} />
            ) : (
              <>
                <span>{t.text || "Type your words"}</span>
                {t.what !== "box" && <i className={t.flip ? "is-flip" : undefined} />}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
