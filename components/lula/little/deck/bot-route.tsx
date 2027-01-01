"use client";

import { useState, useSyncExternalStore } from "react";
import { Flag, Hammer, Navigation, Square, Trash2, Zap } from "lucide-react";
import { batteries, LEVELS, startOf } from "@/lib/lula/little/deck/bot";
import { parKey } from "@/lib/lula/little/deck/deck";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { Board, Coder } from "./bot-board";
import { GameFrame, useLevel, Won } from "./frame";
import { deviceList } from "./device";

export function BotRoute() {
  const l = useLevel("bot-route");
  const { done } = useLula();
  const [blocks, setBlocks] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const v = LEVELS[l.at];
  if (making) return <Maker onLeave={() => setMaking(false)} />;
  return (
    <GameFrame l={l} names={LEVELS.map((x) => x.name)} extra={<button type="button" className="deck-btn deck-btn-line ml-auto !min-h-12 !text-base" onClick={() => setMaking(true)}><Hammer className="h-5 w-5" aria-hidden /> Make your own maps</button>}>
      {(l.at === 3 || l.at === 8) && <p className="mb-4 max-w-2xl rounded-2xl bg-[#22316a] p-4 text-lg">{l.at === 3 ? <><strong className="text-[var(--c)]">New block: Repeat.</strong> Put blocks inside it and pick how many times they run. Programmers call this a loop.</> : <><strong className="text-[var(--c)]">New block: My move.</strong> Teach the bot a trick, then use the whole trick as one block. Programmers call this a function.</>}</p>}
      <Coder
        map={v.map}
        max={v.max}
        par={v.par}
        loops={v.loops}
        fn={v.fn}
        onWin={(n) => {
          setBlocks(n);
          if (n <= v.par) doneOnce(parKey(l.at));
          l.win(Number(hint===l.id));
        }}
      />
      <div className="mt-5">
        {l.won ? (
          <Won l={l} title={blocks <= v.par ? "Delivered, in the fewest blocks!" : "Delivered!"}>
            {blocks <= v.par ? `${blocks} blocks. We couldn't do it in fewer. If you can, show somebody.` : `You used ${blocks} blocks. It can be done in ${v.par}. Change your program and run it again, or keep going.`}
          </Won>
        ) : (
          <p className="text-lg">
            {hint === l.id ? <><strong className="text-[var(--c)]">Hint:</strong> {v.hint}</> : <button type="button" className="min-h-11 font-bold underline underline-offset-4" onClick={() => setHint(l.id)}>I need a hint</button>}
            {done.includes(parKey(l.at)) && <span className="ml-4 text-[#ffc542]">You already have the best score here.</span>}
          </p>
        )}
      </div>
    </GameFrame>
  );
}

/** Maps a kid made, kept on this device. You have to beat your own map before you can keep it. */
interface Mine { name: string; map: string[]; blocks: number }
const isMine = (v: unknown): v is Mine => {
  const m = v as Mine;
  return !!m && typeof m.name === "string" && Number.isFinite(m.blocks) && Array.isArray(m.map) && m.map.length === 6 && m.map.every((r) => typeof r === "string" && /^[.#bF>v<^]{7}$/.test(r));
};
const maps = deviceList<Mine>("lula:deck:maps", isMine, 12);
const BLANK = [".......", ".......", ".......", ">.....F", ".......", "......."];
const PAINT = [
  { c: "#", name: "Wall", I: Square },
  { c: "b", name: "Battery", I: Zap },
  { c: "F", name: "Flag", I: Flag },
  { c: ">", name: "Bot", I: Navigation },
] as const;

function Maker({ onLeave }: { onLeave: () => void }) {
  const mine = useSyncExternalStore(maps.subscribe, maps.get, maps.none);
  const [map, setMap] = useState(BLANK);
  const [brush, setBrush] = useState<string>("#");
  const [step, setStep] = useState<"draw" | "test" | "play">("draw");
  const [beat, setBeat] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [round, setRound] = useState(0);
  const put = (rows: string[], x: number, y: number, c: string) => rows.map((r, k) => (k === y ? r.slice(0, x) + c + r.slice(x + 1) : r));
  function tile(x: number, y: number) {
    const now = map[y][x];
    sfx.tick();
    if (brush === ">") {
      const s = startOf(map);
      // Tapping the bot turns it.
      if (s.x === x && s.y === y) return setMap(put(map, x, y, ">v<^"[(s.turn + 1) % 4]));
      if (now === "F") return;
      return setMap(put(put(map, s.x, s.y, "."), x, y, map[s.y][s.x]));
    }
    if (">v<^F".includes(now)) return;
    if (brush === "F") return setMap(put(map.map((r) => r.replace("F", ".")), x, y, "F"));
    setMap(put(map, x, y, now === brush ? "." : brush));
  }
  const open = (m: Mine) => {
    setMap(m.map);
    setBeat(null);
    setStep("play");
    setRound(round + 1);
  };
  return (
    <div className="deck" style={{ ["--c" as string]: "#4fd8c4" }}>
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6">
        <button type="button" className="deck-btn deck-btn-line !min-h-12 !text-base" onClick={onLeave}>Back to the levels</button>
        <h1 className="mt-5 text-4xl sm:text-5xl">{step === "draw" ? "Make a map" : step === "test" ? "Beat your own map" : "Play a map"}</h1>
        <p className="mt-2 max-w-2xl text-lg text-[#cfd8f5]">{step === "draw" ? "Pick a piece, then tap the board. Tap it again to take it off. With Bot picked, tap the bot to turn it." : step === "test" ? "If you can't beat it, it isn't fair to give it to somebody else." : "Hand it to a friend or a grown-up. Don't help!"}</p>
        {step === "draw" ? (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
            <Board map={map} onTile={tile} />
            <div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Pick a piece">
                {PAINT.map(({ c, name: n, I }) => (
                  <button key={c} type="button" aria-pressed={brush === c} onClick={() => setBrush(c)} className={cn("bot-add", brush === c && "is-picked")}>
                    <I className="h-5 w-5" strokeWidth={3} aria-hidden /> {n}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-lg">{batteries(map)} {batteries(map) === 1 ? "battery" : "batteries"} so far. Three is a good number.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" className="deck-btn" onClick={() => (setBeat(null), setStep("test"))}>Test my map</button>
                <button type="button" className="deck-btn deck-btn-line" onClick={() => setMap(BLANK)}>Start over</button>
              </div>
              {mine.length > 0 && (
                <div className="mt-8">
                  <h2 className="text-2xl">Your maps</h2>
                  <ul className="mt-3 grid gap-2">
                    {mine.map((m, i) => (
                      <li key={`${m.name}${i}`} className="flex gap-2">
                        <button type="button" className="min-h-12 flex-1 rounded-xl bg-[#22316a] px-4 text-left text-lg font-bold hover:bg-[#2c3f86]" onClick={() => open(m)}>
                          {m.name} <span className="font-normal text-[#b9c5ea]">beaten in {m.blocks} blocks</span>
                        </button>
                        <button type="button" aria-label={`Delete ${m.name}`} className="deck-round" onClick={() => window.confirm(`Delete ${m.name}?`) && maps.set(mine.filter((_, k) => k !== i))}>
                          <Trash2 className="h-5 w-5" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <Coder key={round} map={map} max={24} loops fn onWin={(n) => {
              if (step==="test" && batteries(map)>0) award("math",10,{title:"Bot Route", skill:"Map design and testing", page:"bot-builder"});
              sfx.win();
              setBeat(n);
            }} />
            <div className="mt-6">
              {beat === null ? (
                <button type="button" className="min-h-11 text-lg font-bold underline underline-offset-4" onClick={() => setStep("draw")}>{step === "test" ? "Change the map" : "Make another map"}</button>
              ) : step === "play" ? (
                <div className="deck-won" role="status">
                  <p className="font-[family-name:var(--font-pop)] text-2xl font-bold">Beaten in {beat} blocks!</p>
                  <button type="button" className="deck-btn deck-btn-navy mt-4" onClick={() => setStep("draw")}>Back to making maps</button>
                </div>
              ) : (
                <form method="post"
                  className="deck-won"
                  onSubmit={(e) => {
                    e.preventDefault();
                    maps.set([{ name: name.trim() || `Map ${mine.length + 1}`, map, blocks: beat }, ...mine]);
                    setName("");
                    setStep("draw");
                    setBeat(null);
                  }}
                >
                  <p className="font-[family-name:var(--font-pop)] text-2xl font-bold">You beat it in {beat} blocks. It&apos;s fair!</p>
                  <label className="mt-3 block text-lg font-semibold">
                    Name your map
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} className="mt-1 block min-h-12 w-full max-w-sm rounded-xl border-2 border-[#101d38] bg-white px-4" />
                  </label>
                  <button type="submit" className="deck-btn deck-btn-navy mt-4">Keep it</button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
