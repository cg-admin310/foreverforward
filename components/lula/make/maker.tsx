"use client";

// The Game Lab: paint a level, set the rules, beat it, send it in.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PASS } from "@/lib/lula/base";
import { cn } from "@/lib/utils";
import { myGames, submitGame, type MyGame } from "@/lib/actions/lula-games";
import { playerName } from "@/lib/lula/catalog";
import { cleanGame, HEROES, MAX_COLS, MAX_LEVELS, MAX_RULES, MIN_COLS, problems, ROWS, starterGame, starterLevel, THEMES, THENS, TILES, WHENS, type GameData, type ThenId, type WhenId } from "@/lib/lula/maker";
import { EXAMPLES, untouched } from "@/lib/lula/maker-examples";
import { tile } from "@/lib/lula/play-made";
import { award, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { MadePlayer } from "@/components/lula/games/made";

const KEY = "lula:draft";
const CELL = 40;
interface Draft {
  title: string;
  how: string;
  data: GameData;
}
function readDraft(): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const data = cleanGame(d?.data);
    if (data) return { title: String(d.title ?? "").slice(0, 40), how: String(d.how ?? "").slice(0, 140), data };
  } catch {}
  return { title: "", how: "", data: starterGame() };
}

function TileIcon({ id, theme }: { id: string; theme: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.setTransform(56, 0, 0, 56, 4, 4);
    c.clearRect(-1, -1, 3, 3);
    if (id !== ".") tile(c, id, 0, 0, THEMES[theme], 0, false, true);
  }, [id, theme]);
  return <canvas ref={ref} width={64} height={64} className="h-8 w-8" aria-hidden />;
}

/** A whole level, small. */
function Thumb({ data }: { data: GameData }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rows = data.levels[0];
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    const t = THEMES[data.theme];
    c.setTransform(24, 0, 0, 24, 0, 0);
    c.fillStyle = t.sky;
    c.fillRect(0, 0, rows[0].length, ROWS);
    rows.forEach((r, y) => [...r].forEach((id, x) => id !== "." && tile(c, id, x, y, t, 0, false, rows[y - 1]?.[x] !== "#")));
  }, [data, rows]);
  return <canvas ref={ref} width={rows[0].length * 24} height={ROWS * 24} className="h-28 w-full object-cover" aria-hidden />;
}

function Grid({ rows, theme, brush, onPaint }: { rows: string[]; theme: number; brush: string; onPaint: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [at, setAt] = useState<[number, number]>([1, ROWS - 2]);
  const [focus, setFocus] = useState(false);
  const cols = rows[0].length;
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    const t = THEMES[theme];
    c.setTransform(CELL * 2, 0, 0, CELL * 2, 0, 0);
    c.fillStyle = t.sky;
    c.fillRect(0, 0, cols, ROWS);
    rows.forEach((r, y) => [...r].forEach((id, x) => id !== "." && tile(c, id, x, y, t, 0, false, rows[y - 1]?.[x] !== "#")));
    c.strokeStyle = theme === 1 || theme === 3 ? "#ffffff30" : "#0f1e4530";
    c.lineWidth = 0.025;
    c.beginPath();
    for (let x = 0; x <= cols; x++) (c.moveTo(x, 0), c.lineTo(x, ROWS));
    for (let y = 0; y <= ROWS; y++) (c.moveTo(0, y), c.lineTo(cols, y));
    c.stroke();
    if (focus) {
      c.strokeStyle = "#0F1E45";
      c.lineWidth = 0.14;
      c.strokeRect(at[0] + 0.05, at[1] + 0.05, 0.9, 0.9);
      c.strokeStyle = "#FFC93C";
      c.lineWidth = 0.07;
      c.strokeRect(at[0] + 0.05, at[1] + 0.05, 0.9, 0.9);
    }
  }, [rows, theme, at, focus, cols]);
  const tapped = useRef<[number, number] | null>(null);
  const paint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - b.left) / b.width) * cols);
    const y = Math.floor(((e.clientY - b.top) / b.height) * ROWS);
    if (x >= 0 && y >= 0 && x < cols && y < ROWS) onPaint(x, y);
  };
  const name = TILES.find((t) => t.id === rows[at[1]][Math.min(cols - 1, at[0])])!.name;
  return (
    <div className="overflow-x-auto rounded-xl bg-[var(--deep)] p-2">
      <canvas
        ref={ref}
        width={cols * CELL * 2}
        height={ROWS * CELL * 2}
        tabIndex={0}
        role="application"
        aria-label={`Level grid, ${cols} by ${ROWS}. Arrow keys move, space places a ${TILES.find((t) => t.id === brush)!.name}. You're at ${at[0] + 1}, ${ROWS - at[1]}: ${name}.`}
        style={{ width: cols * CELL, height: ROWS * CELL, touchAction: "pan-x" }}
        className="block max-w-none cursor-crosshair outline-none"
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onPointerDown={(e) => {
          if (e.pointerType === "touch") return void (tapped.current = [e.clientX, e.clientY]);
          e.currentTarget.setPointerCapture(e.pointerId);
          paint(e);
        }}
        onPointerUp={(e) => {
          // On a touch screen, a swipe scrolls and only a tap paints.
          const from = tapped.current;
          tapped.current = null;
          if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 10) paint(e);
        }}
        onPointerCancel={() => (tapped.current = null)}
        onPointerMove={(e) => e.buttons === 1 && e.pointerType !== "touch" && paint(e)}
        onKeyDown={(e) => {
          const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
          if (d) setAt([Math.max(0, Math.min(cols - 1, at[0] + d[0])), Math.max(0, Math.min(ROWS - 1, at[1] + d[1]))]);
          else if (e.key === " " || e.key === "Enter") onPaint(at[0], at[1]);
          else return;
          e.preventDefault();
        }}
      />
    </div>
  );
}

const STATUS = { review: "Waiting for us to play it", approved: "In the arcade", changes: "Needs a change" };

export function Maker() {
  const save = useLula();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [past, setPast] = useState<GameData[]>([]);
  const [level, setLevel] = useState(0);
  const [brush, setBrush] = useState<string>("#");
  const [playing, setPlaying] = useState(0);
  const [won, setWon] = useState<boolean | null>(null);
  const [beaten, setBeaten] = useState<string | null>(null);
  const [mine, setMine] = useState<Awaited<ReturnType<typeof myGames>> | null>(null);
  const [replace, setReplace] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => myGames().then(setMine, () => {}), []);
  useEffect(() => {
    // The draft lives in this browser, so it can only be read here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(readDraft());
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!draft) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(draft));
    } catch {}
  }, [draft]);
  const print = useMemo(() => (draft ? JSON.stringify(draft.data) : ""), [draft]);
  if (!draft) return <p className="py-20 text-center text-lg text-[var(--soft)]">Opening your draft…</p>;
  const g = draft.data;
  const set = (data: Partial<GameData>) => {
    setPast((p) => [...p.slice(-80), g]);
    setDraft({ ...draft, data: { ...g, ...data } });
  };
  const undo = () => {
    const back = past[past.length - 1];
    if (!back) return;
    setPast(past.slice(0, -1));
    setDraft({ ...draft, data: back });
    setLevel(Math.min(level, back.levels.length - 1));
  };
  const rows = g.levels[Math.min(level, g.levels.length - 1)];
  const setRows = (r: string[]) => set({ levels: g.levels.map((l, i) => (i === level ? r : l)) });
  const wrong = problems(g);

  function paint(x: number, y: number) {
    if (rows[y][x] === brush) return;
    // Only one Start and one Goal: placing a new one moves it.
    const alone = brush === "S" || brush === "G";
    setRows(rows.map((r, j) => [...r].map((t, i) => (i === x && j === y ? brush : alone && t === brush ? "." : t)).join("")));
  }
  const widen = (by: number) => {
    const cols = rows[0].length + by;
    if (cols < MIN_COLS || cols > MAX_COLS) return;
    setRows(rows.map((r, y) => (by > 0 ? r + (y === ROWS - 1 ? "#" : ".").repeat(by) : r.slice(0, cols))));
  };
  const pick = (label: string, k: "speed" | "jump" | "hearts", items: [number, string][]) => (
    <fieldset>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map(([v, n]) => (
          <button key={v} type="button" aria-pressed={g[k] === v} onClick={() => set({ [k]: v })} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-4 font-semibold", g[k] === v && "bg-[var(--gold)] text-[var(--ink)]")}>
            {n}
          </button>
        ))}
      </div>
    </fieldset>
  );
  const field = "min-h-12 rounded-xl bg-white px-3 font-semibold text-[var(--ink)]";

  async function send() {
    setBusy(true);
    setNote(null);
    const r = await submitGame({ title: draft!.title, how: draft!.how, data: g, replace }).catch(() => ({ success: false as const, error: "That didn't send. Check your connection." }));
    setBusy(false);
    setNote({ ok: r.success, text: r.success ? "Sent. Somebody at Forever Forward will play it." : r.error });
    if (r.success) {
      setReplace(null);
      setBeaten(null); // So the same game can't go in twice.
      if (doneOnce("made:first")) award("math", 60, { title: "Level builder", skill: "Spatial planning" });
      void refresh();
    }
  }
  const load = (m: MyGame) => {
    setReplace(m.id);
    setNote({ ok: true, text: "Here it is, just how you sent it. Fix it up and send it again. Undo brings back what you were building." });
    setPast((p) => [...p.slice(-80), g]);
    setLevel(0);
    setBeaten(null);
    setDraft({ title: m.title, how: m.how, data: m.data ?? g });
  };

  if (playing)
    return (
      <div className="lula fixed inset-0 z-50 flex h-dvh flex-col bg-[var(--ink)]" style={{ minHeight: 0 }}>
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <p className="lula-shout truncate text-lg">{draft.title || "Your game"}</p>
          <button type="button" className="min-h-11 rounded-xl bg-[var(--panel)] px-4 font-bold" onClick={() => setPlaying(0)}>
            Back to building
          </button>
        </div>
        <div className="min-h-0 flex-1">
          {won === null ? (
            <MadePlayer
              key={playing}
              data={g}
              onEnd={(w) => {
                setWon(w);
                if (w) {
                  sfx.win();
                  setBeaten(print);
                }
              }}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-6 px-5 text-center">
              <p className="lula-shout lula-pop text-5xl sm:text-7xl">{won ? "You beat it" : "It got you"}</p>
              <p className="max-w-md text-lg text-[var(--soft)]">{won ? "So it can be done. Now it's ready for somebody else to try." : "Too hard, or just hard enough? You're the designer."}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" className="lula-btn" onClick={() => (setWon(null), setPlaying(playing + 1))}>
                  Play again
                </button>
                <button type="button" className="lula-btn lula-btn-quiet" onClick={() => setPlaying(0)}>
                  Back to building
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );

  return (
    <div className="space-y-12">
      <section aria-labelledby="examples">
        <h2 id="examples" className="text-lg font-bold">
          New here? Open one of these, play it, then change it.
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {EXAMPLES.map((e) => (
            <li key={e.id}>
              <button type="button" className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-[var(--panel)] text-left hover:bg-[#24345F]" onClick={() => (sfx.tick(), set(e.data), setLevel(0))}>
                <Thumb data={e.data} />
                <span className="p-4">
                  <span className="block text-lg font-bold">{e.name}</span>
                  <span className="mt-1 block text-[15px] leading-snug text-[var(--soft)]">{e.about}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[15px] text-[var(--soft)]">Opening one replaces what&apos;s on your grid. Undo brings yours back.</p>
      </section>
      <section>
        <div className="flex flex-wrap items-center gap-2">
          {g.levels.map((_, i) => (
            <button key={i} type="button" aria-pressed={i === level} onClick={() => setLevel(i)} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-4 font-bold", i === level && "bg-white text-[var(--ink)]")}>
              Level {i + 1}
            </button>
          ))}
          {g.levels.length < MAX_LEVELS && (
            <button type="button" className="min-h-11 rounded-xl border-2 border-dashed border-[var(--line)] px-4 font-bold" onClick={() => (set({ levels: [...g.levels, starterLevel(g.view)] }), setLevel(g.levels.length))}>
              Add a level
            </button>
          )}
          {g.levels.length > 1 && (
            <button type="button" className="min-h-11 px-3 font-semibold text-[var(--soft)] underline underline-offset-4" onClick={() => (set({ levels: g.levels.filter((_, i) => i !== level) }), setLevel(Math.max(0, level - 1)))}>
              Delete this level
            </button>
          )}
          <span className="ml-auto flex items-center gap-2 font-semibold">
            <button type="button" className="min-h-11 rounded-xl bg-[var(--panel)] px-4 disabled:opacity-40" disabled={!past.length} onClick={undo}>
              Undo
            </button>
            <button type="button" className="min-h-11 rounded-xl bg-[var(--panel)] px-4 disabled:opacity-40" disabled={rows[0].length <= MIN_COLS} onClick={() => widen(-4)}>
              Shorter
            </button>
            <button type="button" className="min-h-11 rounded-xl bg-[var(--panel)] px-4 disabled:opacity-40" disabled={rows[0].length >= MAX_COLS} onClick={() => widen(4)}>
              Longer
            </button>
          </span>
        </div>
        <div className="my-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12" role="group" aria-label="What to place">
          {TILES.map((t) => (
            <button key={t.id} type="button" title={t.about} aria-label={`${t.name}. ${t.about}`} aria-pressed={brush === t.id} onClick={() => setBrush(t.id)} className={cn("flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl bg-[var(--panel)] text-[13px] font-bold", brush === t.id && "bg-white text-[var(--ink)]")}>
              <TileIcon id={t.id} theme={g.theme} />
              {t.name}
            </button>
          ))}
        </div>
        <p className="mb-3 font-semibold text-[var(--soft)]">{TILES.find((t) => t.id === brush)!.about}.</p>
        <Grid rows={rows} theme={g.theme} brush={brush} onPaint={paint} />
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" className="lula-btn text-lg" disabled={wrong.length > 0} onClick={() => (setWon(null), setPlaying(1))}>
            Play it
          </button>
          <p className="font-semibold" aria-live="polite">
            {wrong[0] ?? (beaten === print ? "Beaten. It's ready to send." : "Beat it yourself before you send it in.")}
          </p>
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <section className="space-y-6">
          <h2 className="lula-shout text-3xl">The feel</h2>
          <fieldset>
            <legend className="mb-2 font-bold">View</legend>
            <div className="flex gap-2">
              {([["side", "From the side"], ["top", "From above"]] as const).map(([v, n]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={g.view === v}
                  onClick={() => {
                    if (g.view === v) return;
                    // An untouched level gets the right starting walls for the new view.
                    const fresh = g.levels.length === 1 && g.levels[0].join() === starterLevel(g.view, g.levels[0][0].length).join();
                    set({ view: v, ...(fresh ? { levels: [starterLevel(v)] } : {}) });
                  }}
                  className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-4 font-semibold", g.view === v && "bg-[var(--gold)] text-[var(--ink)]")}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-bold">Place</legend>
            <div className="flex flex-wrap gap-2">
              {THEMES.map((t, i) => (
                <button key={t.name} type="button" aria-pressed={g.theme === i} onClick={() => set({ theme: i })} className={cn("min-h-12 rounded-xl border-4 border-transparent px-3 font-bold", g.theme === i && "border-[var(--gold)]")} style={{ background: t.sky, color: t.ink }}>
                  {t.name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-bold">Hero</legend>
            <div className="flex gap-2">
              {HEROES.map((h, i) => (
                <button key={h.name} type="button" aria-label={h.name} title={h.name} aria-pressed={g.hero === i} onClick={() => set({ hero: i })} className={cn("h-12 w-12 rounded-xl border-4 border-transparent", g.hero === i && "border-white")} style={{ background: h.color }} />
              ))}
            </div>
          </fieldset>
          {pick("Speed", "speed", [[1, "Easy"], [2, "Quick"], [3, "Fast"]])}
          {g.view === "side" && pick("Jump", "jump", [[1, "Low"], [2, "Medium"], [3, "High"]])}
          {pick("Hearts", "hearts", [[1, "1"], [2, "2"], [3, "3"], [5, "5"]])}
        </section>
        <section>
          <h2 className="lula-shout text-3xl">The rules</h2>
          <p className="mt-2 text-[var(--soft)]">This is the coding part. When something happens, make something else happen.</p>
          <ul className="mt-5 space-y-3">
            {g.rules.map((r, i) => {
              const w = WHENS.find((x) => x.id === r.when)!;
              const change = (p: Partial<typeof r>) => set({ rules: g.rules.map((x, k) => (k === i ? { ...x, ...p } : x)) });
              return (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--panel)] p-3">
                  <strong className="text-[var(--gold)]">When</strong>
                  <select aria-label="When" className={field} value={r.when} onChange={(e) => change({ when: e.target.value as WhenId })}>
                    {WHENS.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.say}
                        {x.n ? " at least…" : ""}
                      </option>
                    ))}
                  </select>
                  {w.n && (
                    <>
                      <input type="number" aria-label={`How many ${w.unit}`} min={1} max={99} value={r.n} onChange={(e) => change({ n: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })} className={cn(field, "w-20")} />
                      <span>{w.unit}</span>
                    </>
                  )}
                  <strong className="text-[var(--gold)]">then</strong>
                  <select aria-label="Then" className={field} value={r.then} onChange={(e) => change({ then: e.target.value as ThenId })}>
                    {THENS.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.say}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="ml-auto min-h-11 px-2 font-semibold underline underline-offset-4" onClick={() => set({ rules: g.rules.filter((_, k) => k !== i) })}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
          {g.rules.length < MAX_RULES && (
            <button type="button" className="lula-btn lula-btn-quiet mt-4" onClick={() => set({ rules: [...g.rules, { when: "gems", n: 5, then: "open" }] })}>
              Add a rule
            </button>
          )}
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 text-[var(--ink)] sm:p-8">
        <h2 className="lula-shout text-3xl">Send it to the arcade</h2>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed">
          Somebody at Forever Forward plays every game first. If it&apos;s good to go, it opens for everyone with your player name on it: <strong>{playerName(save.name)}</strong>.
        </p>
        {mine?.ready === "account" && (
          <p className="mt-4 rounded-xl bg-[#E4EAFB] p-4 text-lg">
            To send one in, you need an account that a parent or guardian sets up. Until then, build and play as much as you want.{" "}
            <Link href="/lula/family" className="font-bold underline underline-offset-4">
              Show a grown-up
            </Link>
          </p>
        )}
        {mine?.ready === "off" && <p className="mt-4 rounded-xl bg-[#E4EAFB] p-4 text-lg">Sending in games is switched off for you. Your parent or guardian can switch it on from their account.</p>}
        {mine?.ready === "course" && (
          <p className="mt-4 rounded-xl bg-[#E4EAFB] p-4 text-lg">
            First, pass{" "}
            <Link href="/lula/learn/make-game" className="font-bold underline underline-offset-4">
              Make a Game
            </Link>
            . That means {PASS} out of 100 on the last check, and you can try it as many times as you need.
          </p>
        )}
        {mine?.ready === "yes" && (
          <form method="post"
            className="mt-6 grid max-w-2xl gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label className="font-bold">
              Name of your game
              <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required minLength={2} maxLength={40} className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-[#8A97BD] px-4 font-normal" />
            </label>
            <label className="font-bold">
              How to play, in one line
              <input value={draft.how} onChange={(e) => setDraft({ ...draft, how: e.target.value })} maxLength={140} className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-[#8A97BD] px-4 font-normal" />
            </label>
            <p>Leave out your real name, your school and anybody else&apos;s name.</p>
            <button type="submit" className="lula-btn justify-self-start" disabled={busy || wrong.length > 0 || beaten !== print || untouched(g)}>
              {untouched(g) ? "Change the level first" : beaten !== print ? "Beat it first" : replace ? "Send the new version" : "Send it in"}
            </button>
          </form>
        )}
        {note && (
          <p role={note.ok ? "status" : "alert"} className={cn("mt-4 text-lg font-bold", !note.ok && "text-[#B3261E]")}>
            {note.text}
          </p>
        )}
        {!!mine?.games.length && (
          <ul className="mt-8 space-y-3">
            {mine.games.map((m) => (
              <li key={m.id} className="rounded-xl bg-[#E4EAFB] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-lg font-extrabold">
                    {m.title} <span className="font-semibold">({STATUS[m.status]}{m.status === "approved" && m.plays > 0 ? `, played ${m.plays} time${m.plays === 1 ? "" : "s"}` : ""})</span>
                  </p>
                  {m.status === "changes" && (
                    <button type="button" className="min-h-11 font-bold underline underline-offset-4" onClick={() => load(m)}>
                      Fix and resend
                    </button>
                  )}
                </div>
                {m.note && <p className="mt-1">From Forever Forward: {m.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
