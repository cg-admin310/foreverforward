"use client";

import { useState } from "react";
import { Minus, PenLine, Plus, Printer } from "lucide-react";
import { CIPHERS, clean, isLetter, lamps, LAMPS, letter, MISSIONS, shape, slide, type Cipher } from "@/lib/lula/little/deck/codes";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { GameFrame, Oops, useLevel, Won, type Level } from "./frame";

export function SecretCodes() {
  const l = useLevel("secret-codes");
  const [write, setWrite] = useState(false);
  if (write) return <Writer onLeave={() => setWrite(false)} />;
  return (
    <GameFrame l={l} names={MISSIONS.map((m) => m.from)} extra={<button type="button" className="deck-btn deck-btn-line ml-auto !min-h-12 !text-base" onClick={() => setWrite(true)}><PenLine className="h-5 w-5" aria-hidden /> Write your own</button>}>
      <Crack l={l} />
    </GameFrame>
  );
}

/** One coded letter, drawn the way its cipher draws it. */
function Glyph({ ch, cipher, shift, className }: { ch: string; cipher: Cipher; shift: number; className?: string }) {
  if (cipher === "wheel") return <span className={cn("font-[family-name:var(--font-pop)] text-3xl font-bold leading-none", className)}>{slide(ch, shift)}</span>;
  if (cipher === "lamps")
    return (
      <svg viewBox="0 0 60 14" className={cn("h-4 w-16", className)}>
        {lamps(ch).map((on, i) => <circle key={i} cx={7 + i * 11.5} cy="7" r="4.6" fill={on ? "#ffc542" : "transparent"} stroke="currentColor" strokeWidth="1.6" />)}
      </svg>
    );
  const { grid, cell, dot } = shape(ch);
  const [col, row] = [cell % 3, Math.floor(cell / 3)];
  // A grid letter keeps the walls it shares with its neighbors.
  const d = grid ? [row > 0 && "M5 6h20", row < 2 && "M5 26h20", col > 0 && "M5 6v20", col < 2 && "M25 6v20"].filter(Boolean).join("") : ["M5 6l10 18L25 6", "M6 6l18 10L6 26", "M24 6L6 16l18 10", "M5 26L15 8l10 18"][cell];
  const at = grid ? [15, 16] : [[15, 11], [11, 16], [19, 16], [15, 21]][cell];
  return (
    <svg viewBox="0 0 30 32" className={cn("h-9 w-9", className)}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {dot && <circle cx={at[0]} cy={at[1]} r="2.8" fill="currentColor" />}
    </svg>
  );
}

const ABC = Array.from({ length: 26 }, (_, i) => letter(i));
function Tool({ cipher, turn, setTurn }: { cipher: Cipher; turn: number; setTurn: (n: number) => void }) {
  const [on, setOn] = useState([false, false, false, false, false]);
  const sum = LAMPS.reduce((n, v, i) => n + (on[i] ? v : 0), 0);
  if (cipher === "wheel")
    return (
      <div>
        <div className="flex items-center gap-3">
          <button type="button" className="deck-round" aria-label="Turn back one" onClick={() => (sfx.tick(), setTurn((turn + 25) % 26))}><Minus className="h-5 w-5" aria-hidden /></button>
          <p className="min-w-24 text-center text-xl font-bold" aria-live="polite">Slide {turn}</p>
          <button type="button" className="deck-round" aria-label="Turn ahead one" onClick={() => (sfx.tick(), setTurn((turn + 1) % 26))}><Plus className="h-5 w-5" aria-hidden /></button>
        </div>
        <ul className="mt-3 grid grid-cols-7 gap-1.5 sm:grid-cols-9">
          {ABC.map((c) => (
            <li key={c} className="rounded-lg bg-[#0a1230] py-1 text-center" aria-label={`Coded ${c} is really ${slide(c, -turn)}`}>
              <span className="block text-base text-[#b9c5ea]">{c}</span>
              <span className="block text-xl font-bold text-[var(--c)]">{slide(c, -turn)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-base text-[#b9c5ea]">Top is the coded letter. Bottom is the real one.</p>
      </div>
    );
  if (cipher === "lamps")
    return (
      <div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lamps">
          {LAMPS.map((v, i) => (
            <button key={v} type="button" aria-pressed={on[i]} onClick={() => (sfx.tick(), setOn(on.map((o, k) => (k === i ? !o : o))))} className={cn("flex h-16 w-12 flex-col items-center justify-center rounded-xl text-xl font-bold sm:w-14", on[i] ? "bg-[#ffc542] text-[#101d38]" : "bg-[#0a1230] text-[#b9c5ea]")}>
              {v}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xl font-semibold" aria-live="polite">Adds up to {sum}. {sum === 0 ? "Turn some lamps on." : sum > 26 ? "No letter that high." : <>That&apos;s <strong className="text-3xl text-[var(--c)]">{letter(sum - 1)}</strong></>}</p>
      </div>
    );
  return (
    <div>
      <ul className="grid grid-cols-6 gap-1.5 sm:grid-cols-7">
        {ABC.map((c) => (
          <li key={c} className="flex flex-col items-center rounded-lg bg-[#0a1230] py-1.5">
            <Glyph ch={c} cipher="shapes" shift={0} className="h-7 w-7 text-[var(--c)]" />
            {/* Some of the key is missing on purpose. */}
            <span className="text-lg font-bold">{"DHMQV".includes(c) ? "?" : c}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-base text-[#b9c5ea]">Five letters got rubbed off the key. Work out what they have to be.</p>
    </div>
  );
}

function Crack({ l }: { l: Level }) {
  const m = MISSIONS[l.at];
  const letters = [...m.text].filter(isLetter);
  const [mine, setMine] = useState<string[]>(() => letters.map(() => ""));
  const [turn, setTurn] = useState(l.at === 0 ? 1 : 0);
  const [said, setSaid] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  let n = -1;
  const words = m.text.split(" ").map((w) => [...w].map((ch) => ({ ch, i: ++n })));
  return (
    <form method="post"
      onSubmit={(e) => {
        e.preventDefault();
        const wrong = letters.filter((c, i) => mine[i] !== c).length;
        if (!wrong) return l.win(Number(hint));
        sfx.wrong();
        setSaid(mine.some((c) => !c) ? "There are still some empty boxes." : wrong === 1 ? "So close! One letter is off." : `${wrong} letters are off. Check the ones you guessed.`);
      }}
    >
      <p className="max-w-3xl text-lg"><strong className="text-[var(--c)]">{CIPHERS[m.cipher].name}.</strong> {CIPHERS[m.cipher].line}</p>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="code-note">
            {words.map((w, k) => (
              <div key={k} className="flex flex-wrap gap-x-1.5 gap-y-3">
                {w.map(({ ch, i }) => (
                  <label key={i} className={cn("flex flex-col items-center justify-end gap-1.5", m.cipher === "lamps" ? "w-[4.4rem]" : "w-11")}>
                    <Glyph ch={ch} cipher={m.cipher} shift={m.shift ?? 0} />
                    <span className="sr-only">{m.cipher === "wheel" ? `Coded letter ${slide(ch, m.shift ?? 0)}` : m.cipher === "lamps" ? `Lamps on: ${LAMPS.filter((_, q) => lamps(ch)[q]).join(", ")}` : `Shape ${i + 1}`}</span>
                    <input
                      data-code={i}
                      value={mine[i]}
                      disabled={l.won}
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const c = clean(e.target.value).replace(/ /g, "").slice(-1);
                        setMine(mine.map((o, q) => (q === i ? c : o)));
                        setSaid(null);
                        if (c) document.querySelector<HTMLInputElement>(`[data-code="${i + 1}"]`)?.focus();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !mine[i]) document.querySelector<HTMLInputElement>(`[data-code="${i - 1}"]`)?.focus();
                      }}
                      className="h-11 w-11 rounded-lg border-2 border-[#101d38] bg-white text-center text-2xl font-bold uppercase"
                    />
                  </label>
                ))}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {!l.won && <button type="submit" className="deck-btn">Check it</button>}
            {!l.won && (hint ? <p className="flex-1 text-lg"><strong className="text-[var(--c)]">Hint:</strong> {m.hint}</p> : <button type="button" className="min-h-11 text-lg font-bold underline underline-offset-4" onClick={() => setHint(true)}>I need a hint</button>)}
          </div>
        </div>
        <div className="rounded-3xl bg-[#1a2752] p-4 sm:p-5">
          <Tool cipher={m.cipher} turn={turn} setTurn={setTurn} />
        </div>
      </div>
      <div className="mt-5">{l.won ? <Won l={l} title="Cracked it!">The message says: <strong>{m.text}</strong></Won> : said ? <Oops>{said}</Oops> : null}</div>
    </form>
  );
}

function Writer({ onLeave }: { onLeave: () => void }) {
  const [text, setText] = useState("");
  const [cipher, setCipher] = useState<Cipher>("shapes");
  const [turn, setTurn] = useState(5);
  const words = clean(text).trim().split(" ").filter(Boolean);
  return (
    <div className="deck activity-room" style={{ ["--c" as string]: "#c5a3ff" }}>
      <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6">
        <div className="print:hidden">
          <button type="button" className="deck-btn deck-btn-line !min-h-12 !text-base" onClick={onLeave}>Back to the messages</button>
          <h1 className="mt-5 text-4xl sm:text-5xl">Write your own</h1>
          <p className="mt-2 max-w-2xl text-lg text-[#cfd8f5]">Type a message, pick a code, then copy it onto paper or print it. It stays on this screen. We never see it.</p>
          <label className="mt-6 block text-lg font-semibold">
            Your message
            <input value={text} maxLength={60} autoComplete="off" onChange={(e) => setText(e.target.value)} placeholder="Letters only, up to 60" className="deck-input mt-1 block w-full max-w-2xl" />
          </label>
          <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Pick a code">
            {(Object.keys(CIPHERS) as Cipher[]).map((c) => (
              <button key={c} type="button" aria-pressed={cipher === c} onClick={() => setCipher(c)} className={cn("bot-add", cipher === c && "is-picked")}>{CIPHERS[c].name}</button>
            ))}
            {cipher === "wheel" && (
              <label className="ml-2 flex items-center gap-2 text-lg font-semibold">
                Slide
                <input type="range" min={1} max={25} value={turn} onChange={(e) => setTurn(Number(e.target.value))} className="w-40 accent-[#c5a3ff]" /> {turn}
              </label>
            )}
          </div>
        </div>
        <div className="code-note mt-6 min-h-36" role="img" aria-label="Your message in code">
          {words.map((w, k) => (
            <div key={k} className="flex flex-wrap items-center gap-x-2 gap-y-3">{[...w].map((ch, i) => <Glyph key={i} ch={ch} cipher={cipher} shift={turn} />)}</div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4 print:hidden">
          <button type="button" className="deck-btn" disabled={!words.length} onClick={() => window.print()}><Printer className="h-5 w-5" aria-hidden /> Print it</button>
          <p className="text-lg">{cipher === "wheel" ? "Tell your friend the number. Don't write it on the note!" : "Does your friend know how to read this one? Teach them first."}</p>
        </div>
      </div>
    </div>
  );
}
