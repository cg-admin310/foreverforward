"use client";

// My First Store. A customer says what they need, a kid finds it, adds it up,
// takes the money and gives back the change. When it's wrong, the customer says
// what they see, and the kid fixes it.

import { ArrowLeft, Check, Delete, Minus, Plus, Volume2 } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CALLS } from "@/lib/lula/little/rescue";
import { hush, say } from "@/lib/lula/little/say";
import { answer, cash, checkNumber, checkPick, count, dayKey, daysDone, EXTRAS, FIRST, GOODS, LAST, learned, makeDay, NEW_SHOP, openShop, PAINTS, PIECE_NAME, PIECES, plan, PLANS, ranOut, runDay, shopName, STORE, sum, told, totalOf, type Coin, type Day, type Grade, type Miss, type Need, type Shop, type Visit } from "@/lib/lula/little/store";
import { award, countPlay, doneOnce, keepShop, noteSkills, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { useToy } from "@/components/lula/little/sync/toy-kit";

const Stage = dynamic(() => import("./stage"), { ssr: false });
const GRADE = "lula:factory-grade";
const pic = (g: number) => `/images/lula/store/g${g}.webp`;
const Good = ({ g }: { g: number }) => <Image src={pic(g)} alt="" width={260} height={260} unoptimized draggable={false} />;

export function FirstStore() {
  const save = useLula();
  const [grade, setGrade] = useState<Grade>(1);
  const [play, setPlay] = useState<{ day: Day; key: number } | null>(null);
  // They picked this day from down the page. Start back at the top, so they see who's talking.
  const day = play?.key;
  useEffect(() => {
    if (day) scrollTo(0, 0);
  }, [day]);
  useEffect(() => {
    // Remembered on this device only. The server can't know it, so it's read after the page is up.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem(GRADE) === "2") setGrade(2);
    return hush;
  }, []);
  const shop = openShop(save.store);
  const begin = (id: string) => {
    sfx.beep();
    if (!shop) keepShop(NEW_SHOP);
    const p = plan(id)!;
    setPlay({ day: makeDay(p), key: Date.now() });
    say(p.hello);
  };
  if (play) {
    const list = PLANS.filter((p) => p.grade === play.day.grade);
    const next = list[(list.findIndex((p) => p.id === play.day.id) + 1) % list.length];
    const shared = { day: play.day, shop: shop ?? NEW_SHOP, extras: extrasFor(save.done), next: next.title, onLeave: () => (hush(), setPlay(null)), onNext: () => begin(next.id) };
    return play.day.order ? <Truck key={play.key} {...shared} /> : <Shift key={play.key} {...shared} />;
  }
  return (
    <Board
      grade={grade}
      shop={shop}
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
const extrasFor = (done: string[]) => Math.min(EXTRAS.length, daysDone(done));

/* ---------- the store's front page ---------- */

function Board({ grade, shop, done, onGrade, onStart }: { grade: Grade; shop: Shop | null; done: string[]; onGrade: (g: Grade) => void; onStart: (id: string) => void }) {
  const { can, calm, awake, boxRef, onReady } = useToy();
  const [paint, setPaint] = useState(false);
  const mine = shop ?? NEW_SHOP;
  const plans = PLANS.filter((p) => p.grade === grade);
  const next = plans.find((p) => !done.includes(dayKey(p)))?.id;
  const n = extrasFor(done);
  const hello = !shop ? "I'm Kairon. This store is yours! Pick a color and a name, and then let's open the doors." : n === 0 ? `${shopName(mine)}! I like it. Ready to open?` : n < EXTRAS.length ? `Welcome back, boss. Your store has ${EXTRAS[n - 1]} now. Finish another day and it gets ${EXTRAS[n]}.` : "Welcome back, boss. Your store has everything! Run any day again. The customers change.";
  const change = (s: Partial<Shop>) => (keepShop({ ...mine, ...s }), sfx.snap());
  return (
    <div className="fac-board">
      <div ref={boxRef} className="fac-parade sto-front">
        {can && <Stage shop={mine} extras={n} whole still={calm} awake={awake} onReady={onReady} />}
        <div className="fac-title">
          <Link href="/lula/little" className="little-round fac-back" aria-label="Back to LULA Littles">
            <ArrowLeft className="h-7 w-7" aria-hidden />
          </Link>
          <h1>{STORE.name}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
        <Talk text={hello} />
        {!shop || paint ? (
          <div className="sto-paint">
            <div role="group" aria-label="Store color">
              {PAINTS.map(([name, color], i) => (
                <button key={name} type="button" aria-pressed={mine.paint === i} onClick={() => change({ paint: i })}>
                  <span style={{ background: color }} />
                  {name}
                </button>
              ))}
            </div>
            {[FIRST, LAST].map((list, k) => (
              <div key={k} role="group" aria-label={k ? "Second word of the name" : "First word of the name"}>
                {list.map((w, i) => (
                  <button key={w} type="button" aria-pressed={(k ? mine.b : mine.a) === i} onClick={() => change(k ? { b: i } : { a: i })}>
                    {w}
                  </button>
                ))}
              </div>
            ))}
            {shop && (
              <button type="button" className="little-btn little-btn-gold" onClick={() => (setPaint(false), sfx.right())}>
                Looks good
              </button>
            )}
          </div>
        ) : (
          <button type="button" className="little-btn little-btn-plain mt-4" onClick={() => (setPaint(true), sfx.tick())}>
            Change the sign
          </button>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-3xl sm:text-4xl">Open for the day</h2>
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
                <span className="fac-num">{done.includes(dayKey(p)) ? <Check className="h-8 w-8" strokeWidth={4} aria-label="Done" /> : i + 1}</span>
                <span className="flex-1">
                  <strong>{p.title}</strong>
                  <span>{p.about}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-3xl text-lg">
          <strong>For the grown-up next to them:</strong> the first set practices reading a list, adding and subtracting within 20, and planning for tomorrow. The second set counts coins, adds two-digit prices, stays inside a budget and makes change from a dollar. A wrong answer gets a hint, never a red X, and there&apos;s no limit on tries. It&apos;s all pretend money. Nothing here can be bought.
        </p>
      </div>
    </div>
  );
}

/** Kairon, or whoever is at the counter. */
function Talk({ text, who, small }: { text: string; who?: string; small?: boolean }) {
  return (
    <div className={cn("fac-omarian", small && "is-small")}>
      {who ? (
        <span className="fac-face sto-who">{who}</span>
      ) : (
        <span className="fac-face sto-face">
          <Image src="/images/lula/players/kairon-front.webp" alt="Kairon" width={413} height={1000} unoptimized />
        </span>
      )}
      <p aria-live="polite">{text}</p>
      <button type="button" className="little-round" aria-label="Hear it" onClick={() => say(text, true)}>
        <Volume2 className="h-7 w-7" aria-hidden />
      </button>
    </div>
  );
}
function Money({ n, coin }: { n: number; coin: Coin }) {
  const bill = coin === "dollars" || n >= 100;
  return (
    <span className="sto-money" data-is={bill ? "bill" : n}>
      {bill ? cash(n, coin) : `${n}¢`}
    </span>
  );
}

interface Shared {
  day: Day;
  shop: Shop;
  extras: number;
  next: string;
  onLeave: () => void;
  onNext: () => void;
}
const whoComes = (day: Day, i: number) => (PLANS.findIndex((p) => p.id === day.id) * 3 + i) % CALLS.length;
/** Puts a finished day in the books. */
function finish(day: Day, misses: Need[], runs: number) {
  noteSkills(learned(day, misses, runs));
  countPlay(STORE.id);
  award("math", 10, { title: STORE.name, skill: STORE.skill, level:"Grade "+day.grade });
  sfx.win();
  return doneOnce(dayKey(day));
}
/** What the store gets, read before the day is saved. */
const gift = (extras: number, isNew: boolean) => (isNew && extras < EXTRAS.length ? ` And look: your store has ${EXTRAS[extras]} now!` : "");

function Closed({ next, onNext, onLeave }: Pick<Shared, "next" | "onNext" | "onLeave">) {
  return (
    <div className="fac-load">
      <button type="button" className="little-btn little-btn-gold" autoFocus onClick={onNext}>
        {next}
      </button>
      <button type="button" className="little-btn little-btn-plain" onClick={onLeave}>
        Back to my store
      </button>
      <Link href="/lula/little/planet" className="little-btn little-btn-plain">
        See it on my planet
      </Link>
    </div>
  );
}

/* ---------- a day at the counter ---------- */

type Thing = { k: number; g: number };
const pays = (d: Day) => d.needs.some((n) => n !== "pick");

/** What they say when it's time for this part. */
function opener(need: Need, v: Visit, basket: number[], d: Day): string {
  if (need === "pick") return v.ask;
  if (need === "total") return "That's everything! How much do I owe you?";
  if (need === "count") return `That's all of it! Here's my money. How much is it?`;
  return `It costs ${cash(totalOf(basket, d), d.coin)}. Here's ${cash(sum(v.pay), d.coin)}. How much do I get back?`;
}

function Shift({ day, shop, extras, next, onLeave, onNext }: Shared) {
  const { can, calm, awake, ready: up, boxRef, onReady, later } = useToy();
  // -1 is before the doors open.
  const [at, setAt] = useState(-1);
  const [step, setStep] = useState(0);
  const [basket, setBasket] = useState<Thing[]>([]);
  const [typed, setTyped] = useState("");
  const [give, setGive] = useState<number[]>([]);
  const [counted, setCounted] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [misses, setMisses] = useState<Need[]>([]);
  const [bye, setBye] = useState(false);
  const [won, setWon] = useState(false);
  const [line, setLine] = useState<{ text: string; who?: string }>({ text: plan(day.id)!.hello });
  const [drag, setDrag] = useState<{ g: number; x: number; y: number; over: boolean } | null>(null);
  const made = useRef(0);
  const grab = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const visit = at < 0 ? null : day.visits[at];
  const need = day.needs[step];
  const who = at < 0 ? undefined : CALLS[whoComes(day, at)].robot;
  const goods = basket.map((b) => b.g);
  const speak = useCallback((text: string, by?: string) => (setLine({ text, who: by }), say(text)), []);

  function arrive(i: number) {
    setAt(i);
    setStep(0);
    setBasket([]);
    setTyped("");
    setGive([]);
    setCounted([]);
    setTries(0);
    setBye(false);
    sfx.door();
    speak(day.visits[i].ask, CALLS[whoComes(day, i)].robot);
  }
  function put(g: number) {
    if (basket.length >= 10) return void (sfx.wrong(), speak("The counter's full! Take something off first."));
    made.current++;
    setBasket([...basket, { k: made.current, g }]);
    sfx.snap();
  }
  const holds = (g: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      grab.current = { x: e.clientX, y: e.clientY, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const s = grab.current;
      if (!s || (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 9)) return;
      s.moved = true;
      setDrag({ g, x: e.clientX, y: e.clientY, over: isOver(e.clientX, e.clientY) });
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const s = grab.current;
      grab.current = null;
      setDrag(null);
      if (!s?.moved) return;
      skipClick.current = true;
      setTimeout(() => (skipClick.current = false), 60);
      if (isOver(e.clientX, e.clientY)) put(g);
      else sfx.off();
    },
    onPointerCancel: () => ((grab.current = null), setDrag(null)),
  });
  /** Anywhere on the picture counts as the counter. */
  function isOver(x: number, y: number) {
    const b = boxRef.current!.getBoundingClientRect();
    return x > b.left && x < b.right && y > b.top && y < b.bottom + 70;
  }

  function hand() {
    if (!visit) return;
    const miss: Miss | null = need === "pick" ? checkPick(visit, goods, day) : checkNumber(need === "change" ? sum(give) : Number(typed || -1), answer(need, visit, goods, day));
    if (miss) {
      sfx.wrong();
      if (!misses.includes(need)) setMisses([...misses, need]);
      setTries(tries + 1);
      setTyped("");
      return speak(told(need, miss, visit, goods, day, tries > 0), who);
    }
    setTries(0);
    setTyped("");
    if (step + 1 < day.needs.length) {
      sfx.right();
      setStep(step + 1);
      return speak(opener(day.needs[step + 1], visit, goods, day), who);
    }
    if (pays(day)) sfx.sale();
    else sfx.right();
    setBye(true);
    setBasket([]);
    speak(["Perfect! Thank you!", "Just what I needed. Thanks!", "Thank you! I'll be back!"][at % 3], who);
    if (at + 1 < day.visits.length) return later(calm ? 1500 : 2900, () => arrive(at + 1));
    later(calm ? 1500 : 2900, () => {
      const isNew = finish(day, misses, 1);
      setWon(true);
      speak(plan(day.id)!.bye + gift(extras, isNew));
    });
  }

  const total = visit ? totalOf(goods, day) : 0;
  const least = Math.min(...PIECES[day.coin]);
  return (
    <div className="fac sto">
      <div className="fac-head">
        <button type="button" className="little-round" aria-label="Back to my store" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <Talk text={line.text} who={line.who} small />
      </div>
      <div ref={boxRef} className="fac-stage sto-stage" data-over={!!drag?.over}>
        {can && <Stage shop={shop} extras={extras} visitor={visit && { who: whoComes(day, at), turn: at, here: !bye, happy: bye }} basket={basket} tags={pays(day) ? day : undefined} pay={visit && !bye && (need === "count" || need === "change") ? visit.pay : undefined} still={calm} awake={awake} onReady={onReady} />}
        {can === false && <p className="fac-wait sto-wait">This computer can&apos;t draw the 3D store, but you can still run it!</p>}
        {can && !up && <p className="fac-wait sto-wait">Turning on the lights…</p>}
        {visit && !bye && !won && (
          <div className="sto-list">
            {visit.kinds ? (
              <>
                <p>Has {cash(visit.wallet!, day.coin)}</p>
                <ul>
                  <li>{visit.kinds.filter((k) => k === "food").length} to eat</li>
                  {visit.kinds.includes("fun") && <li>1 for fun</li>}
                </ul>
              </>
            ) : (
              <>
                <p>{who}&apos;s list</p>
                <ul>
                  {visit.want.map(([g, n]) => (
                    <li key={g}>{count(n, g)}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {at >= 0 && !won && (
          <p className="sto-turn">
            <span>Customer </span>
            {at + 1} of {day.visits.length}
          </p>
        )}
      </div>

      <div className="fac-tray sto-tray">
        {won ? (
          <Closed next={next} onNext={onNext} onLeave={onLeave} />
        ) : at < 0 ? (
          <div className="fac-load">
            <button type="button" className="little-btn little-btn-gold" autoFocus onClick={() => arrive(0)}>
              Open the doors
            </button>
          </div>
        ) : bye ? (
          <p className="fac-watch col-span-full self-center">Bye, {who}!</p>
        ) : (
          <>
            <ul className="sto-counter" aria-label="On the counter" data-open={!!drag?.over}>
              {basket.map((b) => (
                <li key={b.k}>
                  {need === "pick" ? (
                    <button type="button" aria-label={`Put back the ${GOODS[b.g].one}`} onClick={() => (setBasket(basket.filter((x) => x.k !== b.k)), sfx.off())}>
                      <Good g={b.g} />
                    </button>
                  ) : (
                    <Good g={b.g} />
                  )}
                  {pays(day) && <span className="sto-tag">{cash(day.prices[b.g], day.coin)}</span>}
                  {need === "total" && day.grade === 1 && (
                    <span className="sto-dots" aria-hidden>
                      {Array.from({ length: day.prices[b.g] }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                  )}
                </li>
              ))}
              {!basket.length && <li className="sto-empty">Tap what {who} needs</li>}
            </ul>
            {need === "pick" && (
              <>
                <div className="sto-goods" role="group" aria-label="On the shelves">
                  {day.goods.map((g) => (
                    <button key={g} type="button" onClick={() => skipClick.current || put(g)} {...holds(g)}>
                      <Good g={g} />
                      <span>{GOODS[g].one}</span>
                      {pays(day) && <b className="sto-tag">{cash(day.prices[g], day.coin)}</b>}
                    </button>
                  ))}
                </div>
                <button type="button" className="little-btn little-btn-gold" disabled={!basket.length} onClick={hand}>
                  All done
                </button>
              </>
            )}
            {(need === "total" || need === "count") && (
              <>
                {need === "count" && (
                  <div className="sto-pay" role="group" aria-label="Their money. Tap each one as you count it">
                    {visit!.pay.map((p, i) => (
                      <button key={i} type="button" aria-pressed={counted.includes(i)} aria-label={PIECE_NAME[day.coin][p]} onClick={() => (setCounted(counted.includes(i) ? counted.filter((x) => x !== i) : [...counted, i]), sfx.tick())}>
                        <Money n={p} coin={day.coin} />
                      </button>
                    ))}
                  </div>
                )}
                <Pad value={typed} coin={day.coin} onType={setTyped} onGo={hand} />
              </>
            )}
            {need === "change" && (
              <>
                <p className="sto-sum">
                  Costs <strong>{cash(total, day.coin)}</strong> They gave <strong>{cash(sum(visit!.pay), day.coin)}</strong>
                </p>
                <div className="sto-pay" aria-label="Change you're giving back">
                  {give.map((p, i) => (
                    <button key={i} type="button" aria-label={`Take back ${PIECE_NAME[day.coin][p]}`} onClick={() => (setGive(give.toSpliced(i, 1)), sfx.off())}>
                      <Money n={p} coin={day.coin} />
                    </button>
                  ))}
                  <strong className="sto-back" aria-live="polite">
                    {give.length ? `Giving back ${cash(sum(give), day.coin)}` : "Tap the money to give back"}
                  </strong>
                </div>
                <div className="sto-drawer" role="group" aria-label="The money drawer">
                  {PIECES[day.coin].map((p) => (
                    <button key={p} type="button" disabled={give.length >= 14 && p === least} onClick={() => (setGive([...give, p].sort((a, b) => b - a)), sfx.tick())}>
                      <Money n={p} coin={day.coin} />
                      <span>{PIECE_NAME[day.coin][p]}</span>
                    </button>
                  ))}
                </div>
                <button type="button" className="little-btn little-btn-gold" disabled={!give.length} onClick={hand}>
                  Here you go!
                </button>
              </>
            )}
          </>
        )}
      </div>
      {drag && (
        <span className="sto-ghost" style={{ left: drag.x, top: drag.y }}>
          <Good g={drag.g} />
        </span>
      )}
    </div>
  );
}

/** The register's buttons. A keyboard works too. */
function Pad({ value, coin, onType, onGo }: { value: string; coin: Coin; onType: (v: string) => void; onGo: () => void }) {
  const press = (n: number) => {
    sfx.tick();
    if (value.length < 3) onType(value === "0" ? String(n) : value + n);
  };
  const keys = useRef({ press, onGo, value, onType });
  useEffect(() => {
    keys.current = { press, onGo, value, onType };
  });
  useEffect(() => {
    const hit = (e: KeyboardEvent) => {
      const k = keys.current;
      if (/^\d$/.test(e.key)) k.press(Number(e.key));
      else if (e.key === "Backspace") k.onType(k.value.slice(0, -1));
      else if (e.key === "Enter" && k.value && !(e.target instanceof HTMLButtonElement)) k.onGo();
    };
    addEventListener("keydown", hit);
    return () => removeEventListener("keydown", hit);
  }, []);
  return (
    <div className="sto-pad">
      <output aria-label="The register says">
        {coin === "dollars" && "$"}
        {value || "?"}
        {coin === "cents" && "¢"}
      </output>
      <div className="sto-keys" role="group" aria-label="Number buttons">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
          <button key={n} type="button" onClick={() => press(n)}>
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="little-round" aria-label="Erase" disabled={!value} onClick={() => (onType(value.slice(0, -1)), sfx.off())}>
        <Delete className="h-7 w-7" aria-hidden />
      </button>
      <button type="button" className="little-btn little-btn-gold" disabled={!value} onClick={onGo}>
        Ring it up
      </button>
    </div>
  );
}

/* ---------- filling the truck ---------- */

function Truck({ day, shop, extras, next, onLeave, onNext }: Shared) {
  const { can, calm, awake, ready: up, boxRef, onReady, later } = useToy();
  const order = day.order!;
  const [boxes, setBoxes] = useState<number[]>(day.goods.map(() => 0));
  const [runs, setRuns] = useState(0);
  const [now, setNow] = useState<{ i: number; turn: number; here: boolean; happy: boolean; shelf: number[] } | null>(null);
  const [won, setWon] = useState(false);
  const [line, setLine] = useState<{ text: string; who?: string }>({ text: plan(day.id)!.hello });
  const speak = (text: string, who?: string) => (setLine({ text, who }), say(text));
  const used = sum(boxes);
  const open = !!now;

  function set(i: number, by: number) {
    if (by > 0 && used >= order.room) return void (sfx.wrong(), speak(`The truck only holds ${order.room} ${order.box > 1 ? "boxes" : "things"}. Take something off to make room.`));
    setBoxes(boxes.with(i, Math.max(0, boxes[i] + by)));
    (by > 0 ? sfx.snap : sfx.off)();
  }
  function doors() {
    const run = runs + 1;
    setRuns(run);
    const turns = runDay(day, boxes);
    const beat = calm ? 1300 : 3700;
    turns.forEach((t, i) => {
      const who = CALLS[whoComes(day, i)].robot;
      const v = day.visits[i];
      const id = run * 10 + i;
      const come = () => {
        sfx.door();
        setNow({ i, turn: id, here: true, happy: false, shelf: t.shelf });
        speak(v.ask, who);
      };
      if (i) later(i * beat, come);
      else come();
      later(i * beat + beat * 0.5, () => {
        if (t.short) {
          sfx.wrong();
          return speak(ranOut(t.short, day, run > 1), who);
        }
        sfx.right();
        const shelf = t.shelf.map((n, k) => n - sum(v.want.filter(([g]) => g === day.goods[k]).map(([, c]) => c)));
        setNow({ i, turn: id, here: false, happy: true, shelf });
      });
      if (i < turns.length - 1) return;
      if (t.short) return later(i * beat + beat * 0.5 + (calm ? 1200 : 3600), () => setNow(null));
      later((i + 1) * beat, () => {
        const isNew = finish(day, [], run);
        setWon(true);
        speak(plan(day.id)!.bye + gift(extras, isNew));
      });
    });
  }
  const shelf = now?.shelf ?? boxes.map((b) => b * order.box);
  const stock = GOODS.map((_, g) => (day.goods.includes(g) ? shelf[day.goods.indexOf(g)] : 0));
  return (
    <div className="fac sto">
      <div className="fac-head">
        <button type="button" className="little-round" aria-label="Back to my store" onClick={onLeave}>
          <ArrowLeft className="h-7 w-7" aria-hidden />
        </button>
        <Talk text={line.text} who={line.who} small />
      </div>
      <div ref={boxRef} className="fac-stage sto-stage">
        {can && <Stage shop={shop} extras={extras} stock={stock} visitor={now && { who: whoComes(day, now.i), turn: now.turn, here: now.here, happy: now.happy }} still={calm} awake={awake} onReady={onReady} />}
        {can && !up && <p className="fac-wait sto-wait">Turning on the lights…</p>}
        {!open && !won && (
          <ul className="sto-notes" aria-label="Notes for tomorrow">
            {day.visits.map((v, i) => (
              <li key={i}>
                <button type="button" aria-label={`Hear ${CALLS[whoComes(day, i)].robot}'s note: ${v.ask}`} onClick={() => say(v.ask, true)}>
                  <strong>{CALLS[whoComes(day, i)].robot}</strong>
                  {v.want.map(([g, n]) => (
                    <span key={g}>{count(n, g)}</span>
                  ))}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="fac-tray sto-tray">
        {won ? (
          <Closed next={next} onNext={onNext} onLeave={onLeave} />
        ) : (
          <>
            <ul className="sto-order">
              {day.goods.map((g, i) => (
                <li key={g}>
                  <Good g={g} />
                  {open ? (
                    <p>
                      <strong>{shelf[i]}</strong> left
                    </p>
                  ) : (
                    <>
                      <button type="button" className="little-round" aria-label={`Fewer ${GOODS[g].many}`} disabled={!boxes[i]} onClick={() => set(i, -1)}>
                        <Minus className="h-6 w-6" strokeWidth={3.5} aria-hidden />
                      </button>
                      <p aria-live="polite">
                        <strong>{boxes[i]}</strong> {order.box > 1 ? (boxes[i] === 1 ? "box" : "boxes") : boxes[i] === 1 ? GOODS[g].one : GOODS[g].many}
                      </p>
                      <button type="button" className="little-round" aria-label={`More ${GOODS[g].many}`} onClick={() => set(i, 1)}>
                        <Plus className="h-6 w-6" strokeWidth={3.5} aria-hidden />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
            {open ? (
              <p className="fac-watch col-span-full">Watch the shelves…</p>
            ) : (
              <>
                <p className="sto-sum">
                  Truck: <strong>{used}</strong> of {order.room} {order.box > 1 && <>boxes, {order.box} in each</>}
                </p>
                <button type="button" className="little-btn little-btn-gold" disabled={!used} onClick={doors}>
                  Open the doors
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
