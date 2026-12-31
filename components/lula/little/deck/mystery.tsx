"use client";

// The mystery: read, visit three places in any order, then prove what happened.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, NotebookPen } from "lucide-react";
import { DECK } from "@/lib/lula/little/deck/deck";
import { CASES, mysteryCase, WORDS, type Case, type CaseChapter, type CasePlace } from "@/lib/lula/little/deck/cases";
import { hush } from "@/lib/lula/little/say";
import { useSolo } from "@/lib/lula/little/solo";
import { award, doneOnce } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { CaseScene } from "./case-art";
import { Listen, Oops } from "./frame";

type At = { is: "read"; i: number } | { is: "map" } | { is: "place"; id: string } | { is: "solve" } | { is: "end" };

export function Mystery({ id }: { id: string }) {
  const k = mysteryCase(id)!;
  const more = CASES.find((c, i) => i > CASES.indexOf(k)) ?? CASES[0];
  const solo = useSolo();
  const [at, setAt] = useState<At>({ is: "read", i: 0 });
  const [been, setBeen] = useState<string[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) top.current?.scrollIntoView({ block: "start" });
    moved.current = true;
    return hush;
  }, [at]);
  const clues = [...(at.is === "read" ? [] : k.first), ...k.places.filter((p) => been.includes(p.id)).map((p) => p.clue)];
  const go = (n: At) => (sfx.tick(), setAt(n));
  return (
    <div className="deck" style={{ ["--c" as string]: "#ffc542" }} ref={top}>
      <div className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 pt-5 sm:px-6">
        <div className="flex items-center gap-4">
          <Link href={`${DECK}/mystery`} className="deck-round" aria-label="All cases"><ArrowLeft className="h-5 w-5" aria-hidden /></Link>
          <h1 className="text-2xl sm:text-4xl">{k.title}</h1>
        </div>
        <div className={cn("mt-6 grid items-start gap-8", clues.length > 0 && "lg:grid-cols-[1.9fr_1fr]")}>
          <div>
            {at.is === "read" && (
              <Page c={k.start[at.i]} solo={solo.name}>
                <button type="button" className="deck-btn deck-btn-navy" onClick={() => go(at.i + 1 < k.start.length ? { is: "read", i: at.i + 1 } : { is: "map" })}>{k.next[at.i]}</button>
              </Page>
            )}
            {at.is === "map" && (
              <section>
                <h2 className="text-3xl sm:text-4xl">{been.length === 3 ? "You've been everywhere" : "Where do you want to go?"}</h2>
                <p className="mt-2 text-lg text-[#cfd8f5]">{been.length === 3 ? "Read your notebook. Then say what you think happened." : "Any order. A good detective checks all three."}</p>
                <ul className="mt-5 grid gap-4 sm:grid-cols-3">
                  {k.places.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => go({ is: "place", id: p.id })} className="deck-tile !flex h-full w-full flex-col items-stretch justify-start text-left">
                        <CaseScene id={p.chapter.art} className="aspect-video w-full" />
                        <span className="block p-4">
                          <span className="flex items-center gap-2 font-[family-name:var(--font-pop)] text-2xl font-bold">{p.name} {been.includes(p.id) && <Check className="h-6 w-6 text-[#4fd8c4]" strokeWidth={3.5} aria-label="Checked" />}</span>
                          <span className="mt-1 block text-lg text-[#cfd8f5]">{p.tease}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" className="deck-btn mt-6" disabled={been.length < 3} onClick={() => go({ is: "solve" })}>I know what happened</button>
              </section>
            )}
            {at.is === "place" && <Visit key={at.id} p={k.places.find((x) => x.id === at.id)!} solo={solo.name} onDone={() => (setBeen((b) => (b.includes(at.id) ? b : [...b, at.id])), go({ is: "map" }))} />}
            {at.is === "solve" && <Solve k={k} clues={clues} onBack={() => go({ is: "map" })} onDone={() => { award("words", doneOnce(k.key) ? 60 : 0, { title: k.title, skill: "Reading clues" }); sfx.win(); setAt({ is: "end" }); }} />}
            {at.is === "end" && (
              <Page c={k.end} solo={solo.name}>
                <div className="w-full">
                  <p className="rounded-2xl bg-[#ffe9a8] p-5 text-lg font-semibold">{k.job}</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href={`${DECK}/mystery/${more.id}`} className="deck-btn deck-btn-navy">Next case: {more.title}</Link>
                    <Link href={`${DECK}/make/comic`} className="deck-btn deck-btn-line !text-[#101d38]">Draw what happens next</Link>
                    <button type="button" className="deck-btn deck-btn-line !text-[#101d38]" onClick={() => (setBeen([]), go({ is: "read", i: 0 }))}>Read it again</button>
                  </div>
                </div>
              </Page>
            )}
          </div>
          {clues.length > 0 && (
            <aside className="case-book lg:sticky lg:top-20" aria-label="Your notebook">
              <h2 className="flex items-center gap-2 text-2xl"><NotebookPen className="h-6 w-6" aria-hidden /> Your notebook</h2>
              <ol className="mt-3 grid gap-3 text-lg">{clues.map((c) => <li key={c} className="lula-pop">{c}</li>)}</ol>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

/** Marks up the words that have a meaning. */
function Line({ t }: { t: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <p>{t.split(/(\[[a-z]+\])/).map((s, i) => (s[0] === "[" ? <button key={i} type="button" className="case-word" aria-expanded={open === s} onClick={() => setOpen(open === s ? null : s)}>{s.slice(1, -1)}</button> : s))}</p>
      {open && <p className="lula-pop -mt-1 rounded-xl bg-[#d9e2ff] px-4 py-2.5 text-lg" role="status"><strong>{open.slice(1, -1)}:</strong> {WORDS[open.slice(1, -1)]}</p>}
    </>
  );
}
function Page({ c, solo, children }: { c: CaseChapter; solo: string; children: React.ReactNode }) {
  const text = c.text.map((t) => t.replaceAll("{solo}", solo));
  return (
    <article className="case-page">
      <CaseScene id={c.art} className="aspect-[2/1] w-full object-[50%_10%]" />
      <div className="p-5 sm:p-9">
        <div className="flex items-center gap-4"><h2 className="flex-1 text-3xl sm:text-4xl">{c.t}</h2><Listen text={text.join(" ").replace(/[[\]]/g, "")} label="Read this part to me" /></div>
        <div className="mt-4 grid gap-4 text-xl leading-relaxed">{text.map((t) => <Line key={t} t={t} />)}</div>
        <div className="mt-7 flex flex-wrap gap-3">{children}</div>
      </div>
    </article>
  );
}
/** The right answer is written first, so the order is fixed by length instead. */
const mix = <T extends { t: string }>(list: T[]) => [...list].sort((a, b) => ((a.t.length * 7) % 11) - ((b.t.length * 7) % 11));
function Visit({ p, solo, onDone }: { p: CasePlace; solo: string; onDone: () => void }) {
  const [out, setOut] = useState<string[]>([]);
  const [got, setGot] = useState(false);
  return (
    <Page c={p.chapter} solo={solo}>
      <div className="w-full border-t-2 border-[#d9c08f] pt-6" aria-live="polite">
        <p className="text-2xl font-bold">{p.ask}</p>
        <ul className="mt-4 grid gap-2.5">
          {mix(p.options.map((t, i) => ({ t, right: i === 0 }))).map((o) => (
            <li key={o.t}><button type="button" disabled={got || out.includes(o.t)} onClick={() => (o.right ? (sfx.right(), setGot(true)) : (sfx.wrong(), setOut([...out, o.t])))} className={cn("case-pick", got && o.right && "is-right")}>{o.t}</button></li>
          ))}
        </ul>
        {got ? <><p className="lula-pop mt-4 text-xl">{p.right}</p><button type="button" className="deck-btn deck-btn-navy mt-5" onClick={onDone}>Write it down</button></> : out.length > 0 && <p className="mt-4 text-lg font-semibold">Hmm. Read that part again and look for a fact, not a feeling.</p>}
      </div>
    </Page>
  );
}
function Solve({ k, clues, onBack, onDone }: { k: Case; clues: string[]; onBack: () => void; onDone: () => void }) {
  const plan = k.solve;
  const [step, setStep] = useState(0);
  const [said, setSaid] = useState("");
  const [picks, setPicks] = useState<number[]>([]);
  const answer = (o: { right: boolean; say: string }) => {
    if (!o.right) return sfx.wrong(), setSaid(o.say);
    sfx.right();
    setSaid("");
    if (step === 2) onDone();
    else setStep(step + 1);
  };
  const list = step === 0 ? plan.options : plan.fix.options;
  return (
    <section className="case-page p-5 sm:p-9">
      <p className="text-lg font-semibold">Part {step + 1} of 3</p>
      <h2 className="mt-1 text-3xl sm:text-4xl">{step === 0 ? plan.ask : step === 1 ? plan.prove : plan.fix.ask}</h2>
      {step === 1 ? (
        <>
          <ul className="mt-5 grid gap-2.5">
            {clues.map((c, i) => <li key={c}><button type="button" aria-pressed={picks.includes(i)} onClick={() => (sfx.tick(), setSaid(""), setPicks(picks.includes(i) ? picks.filter((n) => n !== i) : [...picks, i].slice(-2)))} className={cn("case-pick", picks.includes(i) && "is-right")}>{c}</button></li>)}
          </ul>
          <button type="button" className="deck-btn deck-btn-navy mt-5" disabled={picks.length < 2} onClick={() => answer({ right: plan.best.every((n) => picks.includes(n)), say: plan.nudge })}>That&apos;s my proof</button>
        </>
      ) : (
        <ul className="mt-5 grid gap-2.5">{mix(list).map((o) => <li key={o.t}><button type="button" onClick={() => answer(o)} className="case-pick">{o.t}</button></li>)}</ul>
      )}
      {said && <div className="mt-5"><Oops>{said}</Oops></div>}
      <button type="button" className="mt-5 min-h-11 text-lg font-bold underline underline-offset-4" onClick={onBack}>Go back and look again</button>
    </section>
  );
}
