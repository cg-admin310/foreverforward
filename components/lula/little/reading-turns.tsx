"use client";

// Reading games for 1st and 2nd grade. Only the job is read out loud. The story stays
// quiet until the kid asks for help, and asking is counted so a grown-up can see it.

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { shuffle } from "@/lib/lula/little/games";
import { clueRound, LOOKS, mailRound, trainRound, type Monster, type Part } from "@/lib/lula/little/reading-games";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { MonsterArt, SKINS } from "./monster";
import { PaperScene } from "./scene";
import { After, Ask, useTries, type TurnProps } from "./turns";

function ReadIt({ onRead }: { onRead: () => void }) {
  return (
    <button type="button" className="little-btn little-btn-plain gap-2" onClick={onRead}>
      <Volume2 className="h-6 w-6" aria-hidden />
      Read it to me
    </button>
  );
}

const ROW: Record<Part, string> = { color: "Color", eyes: "Eyes", top: "On top", skin: "Spots or stripes", wings: "Wings" };
const NAME: Record<string, string> = { "1": "One eye", "2": "Two eyes", "3": "Three eyes", bare: "Nothing on top", plain: "No spots or stripes", none: "No wings" };

export function MonsterMail({ step, used, last, onNext }: TurnProps) {
  const [r] = useState(() => mailRound(step, used));
  const [m, setM] = useState<Monster>({});
  const [wrong, setWrong] = useState<Part | null>(null);
  const [help, setHelp] = useState(0);
  const t = useTries();
  const parts = (Object.keys(LOOKS) as Part[]).filter((p) => r.want[p]);
  const ready = parts.every((p) => m[p]);
  function check() {
    const miss = r.lines.find((l) => m[l.part] !== r.want[l.part]);
    setWrong(miss?.part ?? null);
    if (miss) t.answer(false, "Almost! Read the yellow line again.");
    else t.answer(true, `That's me! Thanks for reading my letter. Love, ${r.name}`);
  }
  return (
    <div>
      <Ask text="Read the letter. Make the monster!" />
      <div className="mx-auto mt-4 grid max-w-4xl items-center gap-3 sm:gap-5 md:grid-cols-2">
        <div className="mail-letter">
          <p className="font-bold">Dear friend,</p>
          <ul className="my-1">
            {r.lines.map((l) => (
              <li key={l.part} className={cn("rounded-lg px-2 py-0.5", wrong === l.part && "bg-[#FFDF80]")}>
                {l.text.split(" ").map((w, i) => (
                  <span key={i} className="cursor-pointer" onClick={() => (setHelp((n) => n + 1), say(w.replace(/[^\w']/g, ""), true))}>{w} </span>
                ))}
              </li>
            ))}
          </ul>
          <p className="font-bold">Love, {r.name}</p>
          {!t.good && (
            <div className="mt-1 flex items-center gap-3 border-t-2 border-dashed border-[#ead7ad] pt-2 text-base leading-snug">
              <button type="button" className="little-round" aria-label="Read the letter to me" onClick={() => (setHelp((n) => n + 1), say(r.lines.map((l) => l.text).join(" "), true))}>
                <Volume2 className="h-6 w-6" aria-hidden />
              </button>
              Stuck on a word? Tap it. Or hear the whole letter.
            </div>
          )}
        </div>
        <div key={t.good ? "done" : "making"} className={cn("text-center", t.good && "mail-hop")}>
          <MonsterArt m={m} happy={!!t.good} label={t.good ? `${r.name}, all done and waving` : "Your monster so far"} className="mx-auto h-32 w-32 sm:h-64 sm:w-64" />
        </div>
      </div>
      {!t.good && (
        <>
          <div className="mx-auto mt-3 grid max-w-4xl gap-2 sm:mt-5 sm:gap-3 sm:grid-cols-2">
            {parts.map((p) => (
              <div key={p} role="group" aria-label={ROW[p]} className="flex justify-center gap-2">
                {LOOKS[p].map((look) => (
                  <button
                    key={look}
                    type="button"
                    aria-label={NAME[look] ?? look}
                    aria-pressed={m[p] === look}
                    onClick={() => (sfx.snap(), setWrong(null), setM((now) => ({ ...now, [p]: look })))}
                    className={cn("little-card flex h-14 min-w-0 flex-1 items-center justify-center p-1 sm:h-20", m[p] === look && "outline outline-4 outline-[#24315E]")}
                  >
                    {p === "color" ? <span className="h-10 w-10 rounded-full sm:h-12 sm:w-12" style={{ background: SKINS[look][0] }} /> : <MonsterArt m={{ [p]: look }} className="h-full w-full" />}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="mt-5 text-center">
            <button type="button" className="little-btn" disabled={!ready} onClick={check}>All done</button>
          </div>
        </>
      )}
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.id, help)} />
    </div>
  );
}

const COACH = ["#D9503F", "#3FA7C9", "#5E9E4A", "#8B6BB8"];

export function StoryTrain({ step, used, last, onNext }: TurnProps) {
  const [r] = useState(() => {
    const s = trainRound(step, used);
    let cards = shuffle(Math.random, [0, 1, 2, 3]);
    // Never dealt already in order.
    if (cards.every((c, i) => c === i)) cards = [2, 0, 3, 1];
    return { ...s, cards };
  });
  const [on, setOn] = useState(0);
  const [help, setHelp] = useState(0);
  const t = useTries();
  function tap(c: number) {
    if (c !== on) return t.answer(false, on === 0 ? "Not that one yet. What starts the story?" : "Not that one yet. What happens next?");
    setOn(on + 1);
    if (on === 3) return t.answer(true, `Choo choo! That's the whole story: ${r.name}.`);
    sfx.snap();
  }
  return (
    <div>
      <Ask text={on === 0 ? "Put the story in order. What happens first?" : on < 4 ? "What happens next?" : r.name} />
      <div className={cn("train mx-auto mt-6 max-w-3xl", t.good && "train-go")} role="img" aria-label={`The story train. ${on} of 4 cars are full.`}>
        <div className="flex items-end gap-1.5 sm:gap-2">
          <svg viewBox="0 0 90 90" className="w-[17%] shrink-0" aria-hidden>
            <g className="train-puff" fill="#fffdf5"><circle cx="70" cy="12" r="8" /><circle cx="58" cy="6" r="6" /></g>
            <path d="M64 24h14v22H64z" fill="#24315E" /><path d="M8 24h36v44H8z" fill="#B23A2C" /><path d="M15 31h20v16H15z" fill="#A9DCE8" /><path d="M40 42h40a8 8 0 0 1 8 8v18H40z" fill="#D9503F" /><path d="M4 18h44v8H4z" fill="#24315E" />
            <g fill="#24315E"><circle cx="24" cy="74" r="12" /><circle cx="66" cy="74" r="12" /></g><g fill="#F2B93B"><circle cx="24" cy="74" r="4.5" /><circle cx="66" cy="74" r="4.5" /></g>
          </svg>
          {r.cars.map(([, art], i) => (
            <div key={i} className="min-w-0 flex-1">
              <div className="overflow-hidden rounded-lg p-1 sm:rounded-xl sm:p-2" style={{ background: COACH[i] }}>
                <div className="flex aspect-[5/3] items-center justify-center overflow-hidden rounded bg-[#fffdf5] text-2xl font-bold sm:text-4xl">
                  {i < on ? <PaperScene art={art} className="little-hop h-full w-full" /> : i + 1}
                </div>
              </div>
              <div className="flex justify-around px-2" aria-hidden><span className="-mt-1 h-4 w-4 rounded-full bg-[#24315E] sm:h-6 sm:w-6" /><span className="-mt-1 h-4 w-4 rounded-full bg-[#24315E] sm:h-6 sm:w-6" /></div>
            </div>
          ))}
        </div>
      </div>
      {t.good ? (
        <ol className="mx-auto mt-6 max-w-2xl text-xl font-semibold leading-relaxed sm:text-2xl">{r.cars.map(([text]) => <li key={text}>{text}</li>)}</ol>
      ) : (
        <>
          <ul className="mx-auto mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:gap-5">
            {r.cards.map((c) => (
              <li key={c}>
                <button type="button" disabled={c < on} onClick={() => tap(c)} className={cn("little-card flex h-full w-full flex-col overflow-hidden text-left", c < on && "opacity-30")}>
                  <PaperScene art={r.cars[c][1]} className="w-full" />
                  <span className="p-3 text-lg font-bold leading-snug sm:p-4 sm:text-2xl">{r.cars[c][0]}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-5 text-center"><ReadIt onRead={() => (setHelp((n) => n + 1), say(r.cards.filter((c) => c >= on).map((c) => r.cars[c][0]).join(" ... "), true))} /></div>
        </>
      )}
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.id, help)} />
    </div>
  );
}

export function ClueCave({ step, used, last, onNext }: TurnProps) {
  const [r] = useState(() => clueRound(step, used));
  const [out, setOut] = useState<number[]>([]);
  const [help, setHelp] = useState(0);
  const t = useTries();
  function tap(i: number) {
    if (i === r.at) return t.answer(true, r.why);
    setOut([...out, i]);
    t.answer(false, `That one doesn't tell you. ${r.ask}`);
  }
  return (
    <div>
      <Ask text={r.ask} also="Read the story. Tap the sentence that tells you." />
      <p className="mt-2 text-center text-lg sm:text-xl">Read the story. Tap the sentence that tells you.</p>
      <div className={cn("cave mx-auto mt-5 grid max-w-4xl items-center gap-4 p-4 sm:gap-6 sm:p-7 md:grid-cols-[1fr_1.2fr]", t.good && "cave-lit")}>
        <PaperScene art={r.art} className="cave-pic mx-auto w-full max-w-[13rem] rounded-2xl sm:max-w-xs md:max-w-none" />
        <ol className="grid gap-2.5">
          {r.lines.map((line, i) => (
            <li key={line}>
              <button type="button" disabled={!!t.good || out.includes(i)} onClick={() => tap(i)} className={cn("cave-line", t.good && i === r.at && "cave-found", out.includes(i) && "cave-no")}>
                {line}
              </button>
            </li>
          ))}
        </ol>
      </div>
      {!t.good && <div className="mt-5 text-center"><ReadIt onRead={() => (setHelp((n) => n + 1), say(r.lines.join(" "), true))} /></div>}
      <After good={t.good} text={t.text} last={last} onNext={() => onNext(t.first, r.id, help)} />
    </div>
  );
}
