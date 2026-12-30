"use client";

// The board and the program list for Bot Route. The same two pieces run the
// built-in levels and the maps kids make.

import { useEffect, useRef, useState } from "react";
import { ArrowUp, CornerUpLeft, CornerUpRight, Flag, Minus, Play, Plus, Repeat, RotateCcw, Sparkles, Trash2, Undo2, X, Zap } from "lucide-react";
import { EMPTY, NAMES, run, size, startOf, type Block, type Frame, type Op, type Program } from "@/lib/lula/little/deck/bot";
import { useSolo } from "@/lib/lula/little/solo";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { Oops } from "./frame";

const ICON = { F: ArrowUp, L: CornerUpLeft, R: CornerUpRight, M: Sparkles, X: Repeat };
const WAY = ["right", "down", "left", "up"];

export function Board({ map, frame, onTile }: { map: string[]; frame?: Frame | null; onTile?: (x: number, y: number) => void }) {
  const solo = useSolo();
  const s = startOf(map);
  const bot = frame ?? s;
  const w = map[0].length;
  const got = frame?.got ?? [];
  const words = map.map((r, y) => `Row ${y + 1}: ${[...r].map((c) => (c === "#" ? "wall" : c === "b" ? "battery" : c === "F" ? "flag" : c === "." ? "floor" : "bot")).join(", ")}`).join(". ");
  return (
    <div className="bot-board" role={onTile ? undefined : "img"} aria-label={onTile ? undefined : `${words}. The bot faces ${WAY[((bot.turn % 4) + 4) % 4]}.`} style={{ ["--w" as string]: w, ["--h" as string]: map.length }}>
      {map.flatMap((r, y) =>
        [...r].map((c, x) => {
          const inside = (
            <>
              {c === "F" && <Flag className="h-[52%] w-[52%] fill-[#ff7a5c] stroke-[#101d38]" aria-hidden />}
              {c === "b" && !got.includes(`${x},${y}`) && <Zap className="bot-cell-zap h-[50%] w-[50%] fill-[#ffc542] stroke-[#101d38]" aria-hidden />}
            </>
          );
          const cls = cn("bot-tile", c === "#" && "is-wall");
          return onTile ? (
            <button key={`${x},${y}`} type="button" className={cls} aria-label={`Row ${y + 1}, tile ${x + 1}: ${c === "#" ? "wall" : c === "b" ? "battery" : c === "F" ? "flag" : c === "." ? "floor" : "bot"}`} onClick={() => onTile(x, y)}>
              {inside}
            </button>
          ) : (
            <span key={`${x},${y}`} className={cls}>
              {inside}
            </span>
          );
        })
      )}
      <span className={cn("bot-me", frame?.bump && "is-bump")} style={{ transform: `translate(${bot.x * 100}%, ${bot.y * 100}%)` }} aria-hidden>
        <span className="bot-beam" style={{ transform: `rotate(${bot.turn * 90}deg)` }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/lula/solo/${solo.id}.webp`} alt="" />
      </span>
    </div>
  );
}

type Into = "main" | "move" | number;
export function Coder({ map, max, par, loops, fn, onWin }: { map: string[]; max: number; par?: number; loops?: boolean; fn?: boolean; onWin: (blocks: number) => void }) {
  const [p, setP] = useState<Program>(EMPTY);
  const [past, setPast] = useState<Program[]>([]);
  const [into, setInto] = useState<Into>("main");
  const [frame, setFrame] = useState<Frame | null>(null);
  const [going, setGoing] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const used = size(p);
  const full = used >= max;

  function change(next: Program) {
    setPast([...past.slice(-30), p]);
    setP(next);
    setFrame(null);
    setSaid(null);
    sfx.tick();
  }
  function add(op: Op | "X") {
    if (full) return setSaid(`That's all ${max} blocks. Can you say the same thing with fewer?`);
    if (op === "X") {
      setInto(p.main.length);
      return change({ ...p, main: [...p.main, { op: "X", n: 2, body: [] }] });
    }
    if (into === "move") return op !== "M" && change({ ...p, move: [...p.move, op] });
    if (typeof into === "number") {
      const b = p.main[into];
      if (b?.op === "X") return change({ ...p, main: p.main.map((o, i) => (i === into && o.op === "X" ? { ...o, body: [...o.body, op] } : o)) });
    }
    change({ ...p, main: [...p.main, { op }] });
  }
  function drop(i: number) {
    setInto("main");
    change({ ...p, main: p.main.filter((_, k) => k !== i) });
  }
  function start() {
    if (!p.main.length) return setSaid("Add a block first. Forward is a good one.");
    clearTimeout(timer.current);
    setSaid(null);
    setGoing(true);
    setFrame(null);
    const { frames, end } = run(map, p);
    let i = 0;
    const pace = frames.length > 30 ? 190 : 330;
    const tick = () => {
      if (i < frames.length) {
        const f = frames[i];
        if (f.got.length > (frames[i - 1]?.got.length ?? 0)) sfx.right();
        setFrame(f);
        i++;
        timer.current = setTimeout(tick, pace);
        return;
      }
      setGoing(false);
      if (end === "win") return onWin(used);
      sfx.wrong();
      setSaid(end === "bump" ? "Bump! The block that's lit up is where it went wrong." : end === "missed" ? "You made it to the flag, but there's still a battery out there." : "It ran out of steps before the flag. What comes next?");
    };
    timer.current = setTimeout(tick, 250);
  }
  function stop() {
    clearTimeout(timer.current);
    setGoing(false);
    setFrame(null);
  }
  const lit = frame?.at ?? "";
  const is = (key: string) => lit === key || lit.startsWith(`${key} `) || lit.startsWith(`${key}.`);
  const chip = (op: Op, key: string, take: () => void, on: boolean) => {
    const I = ICON[op];
    return (
      <button key={key} type="button" disabled={going} aria-label={`${NAMES[op]}. Tap to take it out.`} onClick={take} className={cn("bot-chip", on && "is-on")} data-op={op}>
        <I className="h-5 w-5" strokeWidth={3} aria-hidden />
      </button>
    );
  };
  const set = (i: number, n: number) => change({ ...p, main: p.main.map((o, k) => (k === i && o.op === "X" ? { ...o, n } : o)) });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Board map={map} frame={frame} />
      <div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Add a block">
          {(["F", "L", "R", ...(fn ? ["M"] : []), ...(loops ? ["X"] : [])] as (Op | "X")[]).map((op) => {
            const I = ICON[op];
            return (
              <button key={op} type="button" disabled={going || (op === "M" && into === "move")} onClick={() => add(op)} className="bot-add" data-op={op}>
                <I className="h-5 w-5" strokeWidth={3} aria-hidden /> {NAMES[op]}
              </button>
            );
          })}
        </div>

        <div className={cn("bot-lane mt-4", into === "main" && "is-open")}>
          <button type="button" className="bot-lane-name" aria-pressed={into === "main"} onClick={() => setInto("main")}>
            Program
          </button>
          <div className="flex min-h-14 flex-wrap items-center gap-2">
            {!p.main.length && <p className="text-lg text-[#b9c5ea]">Tap the blocks above to add them here.</p>}
            {p.main.map((b: Block, i) =>
              b.op !== "X" ? (
                chip(b.op, `${i}`, () => drop(i), is(`${i}`))
              ) : (
                <div key={i} className={cn("bot-loop", into === i && "is-open")}>
                  <button type="button" disabled={going} aria-label="Fewer times" className="bot-mini" onClick={() => set(i, Math.max(2, b.n - 1))}>
                    <Minus className="h-4 w-4" strokeWidth={3} aria-hidden />
                  </button>
                  <button type="button" disabled={going} aria-pressed={into === i} className="px-1 text-lg font-bold" onClick={() => (sfx.tick(), setInto(into === i ? "main" : i))}>
                    {b.n} times
                  </button>
                  <button type="button" disabled={going} aria-label="More times" className="bot-mini" onClick={() => set(i, Math.min(9, b.n + 1))}>
                    <Plus className="h-4 w-4" strokeWidth={3} aria-hidden />
                  </button>
                  {b.body.map((o, j) => chip(o, `${i}.${j}`, () => change({ ...p, main: p.main.map((m, k) => (k === i && m.op === "X" ? { ...m, body: m.body.filter((_, q) => q !== j) } : m)) }), is(`${i}.${j}`)))}
                  {!b.body.length && <span className="px-1 text-base">{into === i ? "Now add blocks" : "Empty"}</span>}
                  {into === i ? (
                    <button type="button" disabled={going} className="rounded-full bg-[#101d38] px-3 py-1.5 text-base font-bold !text-white" onClick={() => (sfx.tick(), setInto("main"))}>
                      Close
                    </button>
                  ) : null}
                  <button type="button" disabled={going} aria-label="Take out this repeat" className="bot-mini" onClick={() => drop(i)}>
                    <X className="h-4 w-4" strokeWidth={3} aria-hidden />
                  </button>
                </div>
              )
            )}
          </div>
        </div>
        {fn && (
          <div className={cn("bot-lane mt-3", into === "move" && "is-open")}>
            <button type="button" className="bot-lane-name" aria-pressed={into === "move"} onClick={() => (sfx.tick(), setInto(into === "move" ? "main" : "move"))}>
              My move {into === "move" ? "(adding here)" : "(tap to fill)"}
            </button>
            <div className="flex min-h-12 flex-wrap items-center gap-2">
              {p.move.map((o, j) => chip(o, `m${j}`, () => change({ ...p, move: p.move.filter((_, k) => k !== j) }), lit.endsWith(` m${j}`)))}
              {!p.move.length && <p className="text-lg text-[#b9c5ea]">Make up a move. Then use it as one block.</p>}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {going ? (
            <button type="button" className="deck-btn" onClick={stop}>
              <RotateCcw className="h-5 w-5" aria-hidden /> Stop
            </button>
          ) : (
            <button type="button" className="deck-btn" onClick={start}>
              <Play className="h-5 w-5 fill-current" aria-hidden /> Run it
            </button>
          )}
          <button type="button" className="deck-round" aria-label="Undo" disabled={going || !past.length} onClick={() => (setP(past[past.length - 1]), setPast(past.slice(0, -1)), setInto("main"), setFrame(null), setSaid(null))}>
            <Undo2 className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" className="deck-round" aria-label="Clear everything" disabled={going || !used} onClick={() => (setInto("main"), change(EMPTY))}>
            <Trash2 className="h-5 w-5" aria-hidden />
          </button>
          <p className="ml-auto text-lg font-semibold tabular-nums" aria-live="polite">
            {used} of {max} blocks{par ? <span className="text-[#b9c5ea]">, best is {par}</span> : null}
          </p>
        </div>
        {said && <div className="mt-4"><Oops>{said}</Oops></div>}
      </div>
    </div>
  );
}
