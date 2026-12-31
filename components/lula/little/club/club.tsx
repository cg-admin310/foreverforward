"use client";

// Nari's Detective Club. A kid looks for clues, listens to what everybody says,
// works out what happened, and then says how they know.

import { ArrowDown, ArrowLeft, Check, Search, Volume2, X } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BADGES, caseKey, CLUB, learned, makeCase, NEW_HOUSE, notebook, openHouse, PAINTS, PALS, PLACES, plan, PLANS, solved, stillIn, type Case, type Clue, type Grade, type House, type Step } from "@/lib/lula/little/club";
import { hush, say } from "@/lib/lula/little/say";
import { award, countPlay, doneOnce, keepHouse, noteSkills, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { useToy } from "@/components/lula/little/sync/toy-kit";
import type { Lens } from "./stage";

const Stage = dynamic(() => import("./stage"), { ssr: false });
const GRADE = "lula:factory-grade";
const Snap = ({ pic }: { pic: string }) => <Image src={`/images/lula/club/${pic}.webp`} alt="" width={260} height={260} unoptimized draggable={false} />;

export function DetectiveClub() {
  const save = useLula();
  const [grade, setGrade] = useState<Grade>(1);
  const [play, setPlay] = useState<{ it: Case; key: number } | null>(null);
  useEffect(() => {
    // Remembered on this device only. The server can't know it, so it's read after the page is up.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem(GRADE) === "2") setGrade(2);
    return hush;
  }, []);
  const house = openHouse(save.club);
  const begin = (id: string) => {
    sfx.beep();
    if (!house) keepHouse(NEW_HOUSE);
    const it = makeCase(plan(id)!);
    setPlay({ it, key: Date.now() });
    say(it.hello);
  };
  if (play) {
    const list = PLANS.filter((p) => p.grade === play.it.grade);
    const next = list[(list.findIndex((p) => p.id === play.it.id) + 1) % list.length];
    return <Solve key={play.key} it={play.it} count={solved(save.done).length} next={next.title} onLeave={() => (hush(), setPlay(null))} onNext={() => begin(next.id)} />;
  }
  return (
    <Clubhouse
      grade={grade}
      house={house}
      done={save.done}
      onGrade={(g) => {
        setGrade(g);
        sfx.tick();
        try {
          localStorage.setItem(GRADE, String(g));
        } catch {}
      }}
      onStart={begin}
    />
  );
}

/** Nari, or whoever is talking. */
function Talk({ text, who, small }: { text: string; who?: string; small?: boolean }) {
  return (
    <div className={cn("fac-omarian", small && "is-small")}>
      {who ? (
        <span className="fac-face sto-who">{who}</span>
      ) : (
        <span className="fac-face clu-face">
          <Image src="/images/lula/players/nari-front.webp" alt="Nari" width={381} height={1000} unoptimized />
        </span>
      )}
      <p aria-live="polite">{text}</p>
      <Hear text={text} />
    </div>
  );
}
const Hear = ({ text, label = "Hear it" }: { text: string; label?: string }) => (
  <button type="button" className="little-round" aria-label={label} onClick={() => say(text, true)}>
    <Volume2 className="h-7 w-7" aria-hidden />
  </button>
);

/* ---------- the clubhouse ---------- */

function Clubhouse({ grade, house, done, onGrade, onStart }: { grade: Grade; house: House | null; done: string[]; onGrade: (g: Grade) => void; onStart: (id: string) => void }) {
  const { can, calm, awake, boxRef, onReady } = useToy();
  const [paint, setPaint] = useState(false);
  const mine = house ?? NEW_HOUSE;
  const plans = PLANS.filter((p) => p.grade === grade);
  const next = plans.find((p) => !done.includes(caseKey(p)))?.id;
  const n = solved(done).length;
  const hello = !house
    ? "I'm Nari. Welcome to the club! Pick a color and a badge, and then let's solve a case."
    : n === 0
      ? "I like that badge, Detective. Ready for your first case?"
      : n < PLANS.length
        ? `Welcome back, Detective! You've solved ${n} ${n === 1 ? "case" : "cases"}. Every time you solve one, something new goes on the shelf.`
        : "Every case is solved! Try one again. The clues change every time.";
  const change = (s: Partial<House>) => (keepHouse({ ...mine, ...s }), sfx.snap());
  const prizes = useMemo(() => PLANS.map((p) => (done.includes(caseKey(p)) ? p.prize : null)), [done]);
  return (
    <div className="fac-board">
      <div ref={boxRef} className="fac-parade clu-front">
        {can && <Stage room={{ house: mine, prizes, members: PALS.map((_, i) => i).slice(0, Math.min(n, PALS.length)) }} still={calm} awake={awake} onReady={onReady} />}
        <div className="fac-title">
          <Link href="/lula/little" className="little-round fac-back" aria-label="Back to LULA Littles">
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{CLUB.name}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
        <Talk text={hello} />
        {!house || paint ? (
          <div className="sto-paint">
            <div role="group" aria-label="Club color">
              {PAINTS.map(([name, color], i) => (
                <button key={name} type="button" aria-pressed={mine.paint === i} onClick={() => change({ paint: i })}>
                  <span style={{ background: color }} />
                  {name}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Club badge">
              {BADGES.map((name, i) => (
                <button key={name} type="button" aria-pressed={mine.badge === i} onClick={() => change({ badge: i })}>
                  {name}
                </button>
              ))}
            </div>
            {house && (
              <button type="button" className="little-btn little-btn-gold" onClick={() => (setPaint(false), sfx.right())}>
                Looks good
              </button>
            )}
          </div>
        ) : (
          <button type="button" className="little-btn little-btn-plain mt-4" onClick={() => (setPaint(true), sfx.tick())}>
            Change my badge
          </button>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-3xl sm:text-4xl">Pick a case</h2>
          <div className="fac-grades" role="group" aria-label="Your grade">
            {([1, 2] as const).map((g) => (
              <button key={g} type="button" aria-pressed={grade === g} onClick={() => onGrade(g)}>
                {g === 1 ? "1st grade" : "2nd grade"}
              </button>
            ))}
          </div>
        </div>
        <ol className="mt-5 grid gap-3">
          {plans.map((p, i) => (
            <li key={p.id}>
              <button type="button" className="fac-job" data-next={p.id === next} onClick={() => onStart(p.id)}>
                <span className="fac-num">{done.includes(caseKey(p)) ? <Check className="h-8 w-8" strokeWidth={4} aria-label="Solved" /> : i + 1}</span>
                <span className="flex-1">
                  <strong>{p.title}</strong>
                  <span>{p.about}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-3xl text-lg">
          <strong>For the grown-up next to them:</strong> the first set practices looking closely, place words like under and behind, putting events in order, and checking if something is true. The second set rules people out, solves riddles, reads a clock and tells a fact from a guess. Kids also say how they know. There are no bad guys here, just friends who forgot to ask or got mixed up. A wrong answer gets a hint, and there&apos;s no limit on tries.
        </p>
      </div>
    </div>
  );
}

/* ---------- one case ---------- */

const ORDER = ["First", "Next", "Then", "Last"];

function Solve({ it, count, next, onLeave, onNext }: { it: Case; count: number; next: string; onLeave: () => void; onNext: () => void }) {
  const { can, calm, awake, ready: up, boxRef, onReady, later } = useToy();
  // -1 is before they start. One past the last step is the end.
  const [at, setAt] = useState(-1);
  const [found, setFound] = useState<number[]>([]);
  const [heard, setHeard] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [misses, setMisses] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);
  const [line, setLine] = useState<{ text: string; who?: string }>({ text: it.hello });
  const lens = useRef<Lens>({ x: -400, y: -400, on: false, go: null });
  const glass = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLElement | null)[]>([]);
  const step = it.steps[at] as Step | undefined;
  const over = at >= it.steps.length;
  const props = PLACES[it.place].props;
  // They picked this case from down the page. Start back at the top, with Nari.
  useEffect(() => scrollTo(0, 0), []);
  const speak = useCallback((text: string, who?: string) => (setLine({ text, who }), say(text)), []);

  function go(to: number, first = "") {
    setAt(to);
    setFound([]);
    setHeard([]);
    setChosen([]);
    setTries(0);
    setBusy(false);
    lens.current = { x: -400, y: -400, on: false, go: null };
    const s = it.steps[to];
    if (s) {
      if (s.do === "look") {
        const b = boxRef.current?.getBoundingClientRect();
        lens.current = { x: (b?.width ?? 0) / 2, y: (b?.height ?? 0) * 0.42, on: false, go: null };
      }
      return speak(first ? `${first} ${s.text}` : s.text);
    }
    sfx.win();
    speak(it.end.text, it.end.who === undefined ? undefined : PALS[it.end.who].name);
  }
  function miss(text: string, who?: string) {
    sfx.wrong();
    if (!misses.includes(at)) setMisses([...misses, at]);
    setTries(tries + 1);
    speak(text, who);
  }
  const again = tries > 0 ? 1 : 0;
  /** Right answer: a moment to see it, then on to the next part. */
  function good(first = "", wait = 700) {
    sfx.right();
    setBusy(true);
    later(wait, () => go(at + 1, first));
  }
  function near(i: number) {
    if (step?.do !== "look" || found.includes(i)) return;
    sfx.snap();
    setFound([...found, i]);
    const left = step.clues.length - found.length - 1;
    speak(`${step.clues[i].see}${left ? ` ${left} more to find!` : " That's all of them!"}`);
  }
  function peek(prop: number) {
    if (step?.do !== "look") return;
    lens.current.go = prop;
    const i = step.clues.findIndex((c) => c.prop === prop);
    if (i < 0) return void (sfx.tick(), speak(props[prop].clean));
    if (found.includes(i)) return speak(step.clues[i].see);
    // Without the picture there's nothing to see get close, so it counts right away.
    if (!can) near(i);
  }
  function choose(i: number) {
    if (busy || !step) return;
    if (step.do === "find" || step.do === "who" || step.do === "pick") {
      if (i !== step.right) return miss(step.nope[i][again]);
      if (step.do === "find") {
        setFound([i]);
        return good(step.got, calm ? 300 : 900);
      }
      setChosen([i]);
      return good();
    }
    if (step.do === "ask") {
      sfx.tick();
      if (!heard.includes(i)) setHeard([...heard, i]);
      return speak(step.lines[i], PALS[it.pals[i]].name);
    }
    if (step.do === "rule") {
      sfx.tick();
      setChosen(chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i]);
    }
  }
  function ruleOut() {
    if (step?.do !== "rule") return;
    const fits = chosen.find((i) => !step.out.includes(i));
    if (fits !== undefined) {
      setChosen(chosen.filter((i) => step.out.includes(i)));
      return miss(`Wait, ${PALS[it.pals[fits]].name} does fit this clue. ${step.keep}`);
    }
    if (chosen.length < step.out.length) return miss(`Somebody else doesn't fit. ${again ? step.keep : step.drop}`);
    good();
  }
  function tell() {
    if (step?.do !== "order") return;
    const wrong = chosen.findIndex((c, i) => c !== i);
    if (wrong < 0) return good();
    const text = step.cards[chosen[wrong]];
    setChosen(chosen.slice(0, wrong));
    miss(again ? `What had to happen before this? "${text}"` : `Hmm. Look at "${ORDER[wrong]}." Could something else come sooner?`);
  }
  function sort(fact: boolean) {
    if (step?.do !== "sort" || busy) return;
    const item = step.items[heard.length];
    if (item.fact !== fact) return miss(item.why);
    setTries(0);
    if (heard.length + 1 === step.items.length) return good("You sorted them all!");
    sfx.right();
    const more = step.items[heard.length + 1].text;
    setHeard([...heard, heard.length]);
    say(more);
  }
  function close() {
    noteSkills(learned(it, misses));
    countPlay(CLUB.id);
    award("words", 10, { title: CLUB.name, skill: CLUB.skill, level:"Grade "+it.grade });
    sfx.win();
    const isNew = doneOnce(caseKey(it));
    setWon(true);
    speak(it.bye + (isNew ? (count < PALS.length ? ` And ${PALS[count].name} wants to join your club!` : " Look what's on your shelf now!") : ""));
  }

  // Before they start, nothing is behind them yet, so no clue shows.
  const past = it.steps.slice(0, Math.max(0, at));
  const clues: Clue[] = [...notebook(it, past.length), ...(step?.do === "look" ? found.map((i) => step.clues[i]) : [])];
  const total = it.steps.reduce((n, s) => n + (s.do === "look" ? s.clues.length : 0), 0);
  const inIt = stillIn(it, past.length);
  // Once they know who, that friend steps up.
  const known = over || past.some((s) => s.do === "who") || (inIt.length === 1 && it.pals.length > 1);
  const place = step ? step.do === "look" || step.do === "find" || step.do === "sort" || step.do === "order" || (step.do === "pick" && (it.items.length > 0 || step.skill === "time")) : at < 0;
  const letters = step?.do === "find" && !!step.targets[0].what;
  const sit = step?.do === "find" ? (letters ? "items" : "props") : step?.do === "look" ? "props" : step?.do === "ask" || step?.do === "who" || step?.do === "rule" ? "pals" : "none";
  const items = step?.do === "find" ? [...step.targets, ...it.items, ...(!letters && found.length && it.prize ? [{ what: it.id === "facts" ? "drum" : "letter", prop: step.right, rel: "by" as const }] : [])] : it.items;
  const old = past.flatMap((s) => (s.do === "look" ? s.clues : []));
  const hidden = step?.do === "look" ? step.clues : old;
  const lines = it.steps.slice(0, at + 1).findLast((s) => s.do === "ask");
  const showTime = it.clock && (step?.do === "who" || step?.do === "ask" || step?.do === "pick");
  const pins: { label: string; show?: string; pressed?: boolean }[] =
    sit === "props"
      ? props.map((p) => ({ label: `${step?.do === "look" ? "Look by" : "Tap"} ${p.name}` }))
      : sit === "items" && step?.do === "find"
        ? step.targets.map((t) => ({ label: `The envelope ${t.rel} ${props[t.prop].name}` }))
        : sit === "pals"
          ? it.pals.map((p, i) => ({ label: step?.do === "ask" ? `Ask ${PALS[p].name}` : PALS[p].name, show: PALS[p].name, pressed: step?.do === "rule" ? chosen.includes(i) || !inIt.includes(i) : undefined }))
          : [];

  function drag(e: React.PointerEvent<HTMLDivElement>) {
    if (step?.do !== "look" || (e.pointerType !== "mouse" && !e.buttons)) return;
    const b = e.currentTarget.getBoundingClientRect();
    Object.assign(lens.current, { x: e.clientX - b.left, y: e.clientY - b.top - (e.pointerType === "mouse" ? 0 : 34), on: true, go: null });
  }
  return (
    <div className="fac sto clu">
      <div className="fac-head">
        <button type="button" className="little-round" aria-label="Back to the clubhouse" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <Talk text={line.text} who={line.who} small />
      </div>
      <div ref={boxRef} className="fac-stage clu-stage" data-place={it.place} data-look={step?.do === "look"} onPointerMove={drag} onPointerDown={drag}>
        {can && (
          <Stage
            scene={{
              place: it.place,
              view: place ? "place" : "pals",
              items,
              hidden,
              found: step?.do === "look" ? found : hidden.map((_, i) => i),
              pals: it.pals.map((who, i) => ({ who, out: !inIt.includes(i), front: known && who === it.end.who && it.pals.length > 1, happy: over })),
              prize: over ? it.prize : undefined,
              over: sit,
              lens,
              glass,
              buttons,
              onNear: near,
            }}
            still={calm}
            awake={awake}
            onReady={onReady}
          />
        )}
        {can === false && <p className="fac-wait sto-wait clu-flat">This computer can&apos;t draw the 3D picture, but you can still use the buttons.</p>}
        {can && !up && <p className="fac-wait sto-wait">Looking for my magnifying glass…</p>}
        <div className={cn("clu-pins", can === false && "is-flat")}>
          {pins.map((p, i) => (
            <button
              key={`${at}-${i}`}
              ref={(el) => void (buttons.current[i] = el)}
              type="button"
              aria-label={p.label}
              aria-pressed={p.pressed}
              disabled={busy || (sit === "pals" && !inIt.includes(i))}
              data-heard={heard.includes(i)}
              onClick={() => (step?.do === "look" ? peek(i) : choose(i))}
            >
              {p.pressed && <X className="clu-x" strokeWidth={4} aria-hidden />}
              {p.show && <span>{p.show}</span>}
              {can === false && !p.show && p.label}
            </button>
          ))}
        </div>
        <div ref={glass} className="clu-glass" hidden={step?.do !== "look" || !can} aria-hidden>
          <i />
        </div>
        {showTime && <Clock at={it.clock!} />}
      </div>

      <div className="fac-tray sto-tray clu-tray">
        {at < 0 ? (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={() => go(0)}>
              Start the case
            </button>
          </div>
        ) : won ? (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={onNext}>
              {next}
            </button>
            <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
              Back to the clubhouse
            </button>
            <Link href="/lula/little/planet" className="little-btn little-btn-plain">
              See it on my planet
            </Link>
          </div>
        ) : over ? (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={close}>
              Case closed!
            </button>
          </div>
        ) : (
          <>
            {total > 0 && step?.do !== "order" && step?.do !== "rule" && (
              <ul className="clu-book" aria-label="Your notebook">
                {Array.from({ length: Math.max(clues.length, step?.do === "look" ? step.clues.length : 0) }, (_, i) =>
                  clues[i] ? (
                    <li key={i}>
                      <button type="button" onClick={() => say(clues[i].see, true)}>
                        <Snap pic={clues[i].pic} />
                        <span>{clues[i].see}</span>
                      </button>
                    </li>
                  ) : (
                    <li key={i} className="clu-blank">
                      <Search className="h-8 w-8" aria-hidden />
                      <span className="sr-only">Not found yet</span>
                    </li>
                  )
                )}
              </ul>
            )}
            {step?.do === "look" && (
              <button type="button" className="little-btn little-btn-gold" disabled={found.length < step.clues.length} onClick={() => go(at + 1)}>
                {found.length < step.clues.length ? `${found.length} of ${step.clues.length} found` : "I found them all!"}
              </button>
            )}
            {step?.do === "find" && (
              <div className="clu-note">
                <p>{step.note}</p>
                <Hear text={step.note} label="Hear the note" />
              </div>
            )}
            {lines?.do === "ask" && (step?.do === "ask" || step?.do === "who") && (
              <ul className="clu-said">
                {it.pals.map((p, i) => (
                  <li key={p}>
                    <button type="button" disabled={busy} onClick={() => (step.do === "ask" ? choose(i) : say(lines.lines[i], true))}>
                      <strong>{PALS[p].name}</strong>
                      <span>{step.do === "who" || heard.includes(i) ? lines.lines[i] : "Tap to listen"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {step?.do === "ask" && (
              <button type="button" className="little-btn little-btn-gold" disabled={heard.length < it.pals.length} onClick={() => go(at + 1)}>
                I heard everybody
              </button>
            )}
            {step?.do === "who" && <p className="clu-tip">Tap the friend you think it was</p>}
            {step?.do === "rule" && (
              <>
                <div className="clu-one">
                  <Snap pic={step.clue.pic} />
                  <p>{step.clue.see}</p>
                  <Hear text={step.clue.see} label="Hear the clue" />
                </div>
                <button type="button" className="little-btn little-btn-gold" disabled={!chosen.length || busy} onClick={ruleOut}>
                  It can&apos;t be them
                </button>
              </>
            )}
            {step?.do === "order" && (
              <>
                <ol className="clu-order">
                  {ORDER.map((w, i) => (
                    <li key={w} data-full={chosen[i] !== undefined}>
                      <strong>{w}</strong>
                      {chosen[i] === undefined ? (
                        <span aria-hidden>{i === chosen.length ? <ArrowDown className="h-6 w-6" /> : ""}</span>
                      ) : (
                        <button type="button" disabled={busy} aria-label={`Take back: ${step.cards[chosen[i]]}`} onClick={() => (setChosen(chosen.filter((_, k) => k !== i)), sfx.off())}>
                          {step.cards[chosen[i]]}
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
                {chosen.length < 4 ? (
                  <ul className="clu-cards">
                    {step.mixed.filter((c) => !chosen.includes(c)).map((c) => (
                      <li key={c}>
                        <button type="button" onClick={() => (setChosen([...chosen, c]), sfx.snap(), say(step.cards[c]))}>
                          {step.cards[c]}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <button type="button" className="little-btn little-btn-gold clu-wide" disabled={busy} onClick={tell}>
                    That&apos;s the story!
                  </button>
                )}
              </>
            )}
            {step?.do === "pick" && (
              <ul className="clu-pick" data-short={step.options.every((o) => o.length < 8)}>
                {step.options.map((o, i) => (
                  <li key={o}>
                    <button type="button" disabled={busy} aria-pressed={chosen.includes(i)} onClick={() => choose(i)}>
                      {step.from && <strong>{PALS[step.from[i]].name}</strong>}
                      <span>{o}</span>
                    </button>
                    <Hear text={o} label={`Hear: ${o}`} />
                  </li>
                ))}
              </ul>
            )}
            {step?.do === "sort" && (
              <>
                <div className="clu-note">
                  <p>{step.items[heard.length].text}</p>
                  <Hear text={step.items[heard.length].text} label="Hear it" />
                </div>
                <div className="clu-sort">
                  <button type="button" className="little-btn little-btn-gold" disabled={busy} onClick={() => sort(true)}>
                    Fact: we can check it
                  </button>
                  <button type="button" className="little-btn little-btn-plain" disabled={busy} onClick={() => sort(false)}>
                    Guess: we can&apos;t check it
                  </button>
                  <span>
                    {heard.length + 1} of {step.items.length}
                  </span>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The clock that stopped. The short hand moves a little past the hour, like a real one. */
function Clock({ at: [h, m] }: { at: [number, number] }) {
  return (
    <svg className="clu-clock" viewBox="0 0 100 100" role="img" aria-label="A clock with a short hand and a long hand">
      <circle cx="50" cy="50" r="47" fill="#fffdf5" stroke="#101d38" strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) / 6) * Math.PI;
        return (
          <text key={i} x={50 + Math.sin(a) * 35} y={50 - Math.cos(a) * 35} textAnchor="middle" dominantBaseline="central" fontSize="12.5" fontWeight="700" fill="#101d38">
            {i + 1}
          </text>
        );
      })}
      <line x1="50" y1="50" x2="50" y2="31" stroke="#c23b28" strokeWidth="6" strokeLinecap="round" transform={`rotate(${h * 30 + m / 2} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2="20" stroke="#101d38" strokeWidth="4" strokeLinecap="round" transform={`rotate(${m * 6} 50 50)`} />
      <circle cx="50" cy="50" r="4" fill="#101d38" />
    </svg>
  );
}
