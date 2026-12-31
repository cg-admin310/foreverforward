"use client";
import { finishSyncTask } from "@/lib/lula/little/sync-learning";

// Things to do with a grown-up. The doing happens off the screen; the page
// holds the pictures, the questions, and a high five that takes two people.

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { SayButton } from "@/components/lula/little/say-button";

function Card({ task, title, what, color, art, children }: { task:"warm"|"fan"|"teach"; title: string; what: string; color: string; art: React.ReactNode; children: React.ReactNode }) {
  const [did, setDid] = useState(false);
  return (
    <li className="duo" style={{ "--c": color } as React.CSSProperties} data-did={did}>
      <div className="duo-art">{art}</div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <h3 className="flex-1 text-3xl leading-tight">{title}</h3>
          <SayButton text={`${title}. ${what}`} label={`Hear: ${title}`} />
        </div>
        <p className="mb-4 mt-2 text-lg leading-snug">{what}</p>
        {children}
        <button
          type="button"
          aria-pressed={did}
          className="duo-did" disabled={did}
          onClick={() => {
            if (did) return;
            finishSyncTask(task,"Together");
            setDid(true);
            sfx.win();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="m12 2 3 6.600 7 .8-5.200 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L2 9.400l7-.8z" />
          </svg>
          {did ? "We did it!" : "Tap when you did it"}
        </button>
      </div>
    </li>
  );
}

// ---------- Find the warm side

const SIDES = [
  { name: "Front", why: "Out the front? Most blow warm air out the back, but every machine is different." },
  { name: "Side", why: "Out the side! Lots of small computers do that." },
  { name: "Back", why: "Out the back! That's where most big ones blow it." },
];
function WarmSide() {
  const [at, setAt] = useState<number | null>(null);
  const out = at ?? 2;
  return (
    <Card
      task="warm" title="Find the warm side"
      what="Turn on a computer or a game console. Hold your hands near it, but don't touch. Where's the warm air?"
      color="#ff7a59"
      art={
        <svg viewBox="0 0 320 200" aria-hidden className={cn("h-full w-full", at !== null && "is-on")}>
          <ellipse cx="160" cy="170" rx="118" ry="13" fill="#c94f35" opacity=".5" />
          <g className="duo-cool" stroke="#dff6ff" strokeWidth="8" strokeLinecap="round" fill="none">
            {[70, 98, 126].map((y) => (
              <path key={y} d={`M14 ${y}q15-11 30 0t30 0`} />
            ))}
          </g>
          <g className="duo-warm" stroke="#ffe27a" strokeWidth="8" strokeLinecap="round" fill="none" transform={out === 0 ? "translate(320) scale(-1 1)" : out === 1 ? "translate(62 224) rotate(-90)" : undefined}>
            {[70, 98, 126].map((y) => (
              <path key={y} d={`M246 ${y}q15-11 30 0t30 0`} />
            ))}
          </g>
          <rect x="92" y="34" width="136" height="132" rx="20" fill="#22356b" />
          <rect x="100" y="42" width="120" height="116" rx="14" fill="#fffdf5" />
          <g className="duo-spin">
            <circle cx="160" cy="100" r="41" fill="#22356b" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <path key={a} d="M160 100c-4-16 2-32 14-35 9 8 3 26-14 35z" fill="#8fd8f2" transform={`rotate(${a} 160 100)`} />
            ))}
            <circle cx="160" cy="100" r="8" fill="#ffb92e" />
          </g>
        </svg>
      }
    >
      <fieldset className="mt-auto">
        <legend className="font-bold">Where did you feel it?</legend>
        <div className="mt-2 flex gap-2">
          {SIDES.map((s, i) => (
            <button key={s.name} type="button" className="duo-pick" aria-pressed={at === i} onClick={() => (setAt(i), sfx.right(), say(s.why))}>
              {s.name}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="my-3 min-h-[4.200rem] text-lg leading-snug" aria-live="polite">
        {at !== null && SIDES[at].why}
      </p>
    </Card>
  );
}

// ---------- Make a paper fan

const FOLDS = 8;
function Paper({ n, fast }: { n: number; fast: boolean }) {
  if (n >= FOLDS)
    return (
      <g className="duo-fan" style={{ "--t": fast ? "0.55s" : "1.9s" } as React.CSSProperties}>
        {Array.from({ length: 16 }, (_, i) => {
          const at = (k: number) => ((k / 16) * 150 - 165) * (Math.PI / 180);
          const [a, b] = [at(i), at(i + 1)];
          return <path key={i} d={`M160 176 ${160 + Math.cos(a) * 138} ${176 + Math.sin(a) * 138} ${160 + Math.cos(b) * 138} ${176 + Math.sin(b) * 138}z`} fill={i % 2 ? "#fffdf5" : "#ff9a5c"} />;
        })}
        <circle cx="160" cy="176" r="12" fill="#22356b" />
      </g>
    );
  // The folded part gathers on the left while the flat part gets shorter.
  const wide = 16;
  const flat = (FOLDS - n) * 24;
  const left = 160 - (n * wide + flat) / 2;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} className="duo-pleat" d={`M${left + i * wide} ${i % 2 ? 48 : 38}l${wide} ${i % 2 ? -10 : 10}v116l-${wide} ${i % 2 ? 10 : -10}z`} fill={i % 2 ? "#ffe3cf" : "#ff9a5c"} />
      ))}
      <rect x={left + n * wide} y="38" width={flat} height="116" fill="#fffdf5" />
      {Array.from({ length: FOLDS - n - 1 }, (_, i) => (
        <path key={i} d={`M${left + n * wide + (i + 1) * 24} 44v104`} stroke="#e4c9a0" strokeWidth="2.500" strokeDasharray="7 7" />
      ))}
    </g>
  );
}
function PaperFan() {
  const [n, setN] = useState(0);
  const [fast, setFast] = useState(false);
  const made = n >= FOLDS;
  return (
    <Card
      task="fan" title="Make a paper fan"
      what="Get a sheet of paper. Fold a skinny strip, flip it over, and fold it back. Keep going!"
      color="#ffb92e"
      art={
        <svg viewBox="0 0 320 200" aria-hidden className="h-full w-full">
          <Paper n={n} fast={fast} />
        </svg>
      }
    >
      <div className="mt-auto">
        <p className="font-bold" aria-live="polite">
          {made ? "Pinch the bottom and wave it. When is it cooler?" : n ? `${n} of ${FOLDS} folds. Flip it over!` : "Fold along with me."}
        </p>
        <div className="mt-2 flex gap-2">
          {made ? (
            <>
              <button type="button" className="duo-pick" aria-pressed={!fast} onClick={() => (setFast(false), sfx.tick())}>
                Slow
              </button>
              <button type="button" className="duo-pick" aria-pressed={fast} onClick={() => (setFast(true), sfx.tick())}>
                Fast
              </button>
              <button type="button" className="duo-pick" onClick={() => setN(0)}>
                New paper
              </button>
            </>
          ) : (
            <button type="button" className="duo-pick" onClick={() => (setN(n + 1), n + 1 === FOLDS ? sfx.win() : sfx.tick())}>
              Fold it
            </button>
          )}
        </div>
      </div>
      <p className="my-3 min-h-[4.200rem] text-lg leading-snug">{made && "Moving air carries heat away. That's how a fan cools you and a computer."}</p>
    </Card>
  );
}

// ---------- Be the teacher

const CURLS = [[-34, -20, 13], [-29, -36, 14], [-14, -47, 15], [4, -51, 15], [21, -44, 15], [33, -30, 13], [36, -15, 11], [-6, -34, 18], [14, -32, 17]];
/** A face about 80 across, centered on x and y. */
function Face({ x, y, size, skin, top, kid, talks }: { x: number; y: number; size: number; skin: string; top: string; kid?: boolean; talks: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-62 112c0-46 22-62 62-62s62 16 62 62z" fill={top} />
      <path d="M-16 26h32v28c0 10-32 10-32 0z" fill={skin} />
      <path d="M-16 40q16 12 32 0v10q-16 10-32 0z" fill="#3a1d12" opacity=".22" />
      <path d="M-22 53q22 20 44 0" fill="none" stroke="#fffdf5" strokeWidth="6" strokeLinecap="round" />
      {kid ? CURLS.map(([cx, cy, r]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} fill="#2a1912" />) : <path d="M-36 4c-5-38 8-50 36-50s41 12 36 50z" fill="#1e1310" />}
      <circle cx="-36" cy="3" r="8" fill={skin} />
      <circle cx="36" cy="3" r="8" fill={skin} />
      <path d="M-35-8c0-20 14-27 35-27s35 7 35 27v10c0 24-17 37-35 37s-35-13-35-37z" fill={skin} />
      {!kid && <path d="M-35 0c0 28 14 43 35 43s35-15 35-43c-3 12-8 15-17 15-6 0-10-3-18-3s-12 3-18 3c-9 0-14-3-17-15z" fill="#1e1310" />}
      <path d="M-23-14q8-6 15-1M23-14q-8-6-15-1" fill="none" stroke="#1e1310" strokeWidth="3.600" strokeLinecap="round" />
      {[-15, 15].map((e) => (
        <g key={e}>
          <ellipse cx={e} cy="-2" rx="6.600" ry="7.400" fill="#fffdf5" />
          <circle cx={e + (kid ? 1.6 : -1.6)} cy="-1.500" r="4.200" fill="#23130d" />
          <circle cx={e + (kid ? 3 : -0.2)} cy="-3.200" r="1.400" fill="#fff" />
        </g>
      ))}
      <path d="M-5 9q5 4 10 0" fill="none" stroke="#3a1d12" strokeWidth="2.800" strokeLinecap="round" opacity=".55" />
      {talks ? <ellipse className="duo-mouth" cx="0" cy="23" rx="9" ry="7" fill="#4a1712" /> : <path d="M-12 18q12 14 24 0z" fill="#fffdf5" stroke="#4a1712" strokeWidth="1.500" strokeLinejoin="round" />}
    </g>
  );
}
const TURNS = [
  { who: "Your turn", ask: "Why does a computer need a fan?", go: "Start teaching" },
  { who: "Trade!", ask: "Now they teach you one thing they know how to do.", go: "Their turn" },
];
const MINUTE = 60000;
function Teacher() {
  const [turn, setTurn] = useState(0);
  const [on, setOn] = useState(false);
  const over = turn >= TURNS.length;
  const next = () => {
    setOn(false);
    setTurn(turn + 1);
    sfx.win();
    if (turn === 0) say("Trade! Now they teach you.");
  };
  const done = useRef(next);
  useEffect(() => {
    done.current = next;
  });
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => done.current(), MINUTE);
    return () => clearTimeout(t);
  }, [on]);
  const now = TURNS[Math.min(turn, 1)];
  return (
    <Card
      task="teach" title="Be the teacher"
      what="Teach your grown-up something for one minute. Then trade places!"
      color="#3d8fe0"
      art={
        <svg viewBox="0 0 320 200" aria-hidden className="h-full w-full">
          <g className={cn(!over && turn === 0 && on && "duo-talker")} style={{ transformOrigin: "78px 200px" }}>
            <Face x={78} y={128} size={0.86} skin="#8f5a3a" top="#ffb92e" kid talks={!over && turn === 0 && on} />
          </g>
          <g className={cn(!over && turn === 1 && on && "duo-talker")} style={{ transformOrigin: "242px 200px" }}>
            <Face x={242} y={112} size={1.06} skin="#744630" top="#22356b" talks={!over && turn === 1 && on} />
          </g>
          {!over && (
            <g transform={turn === 0 ? "translate(116 14)" : "translate(84 10)"}>
              <path d={turn === 0 ? "M20 56 2 78l34-12z" : "M100 54l22 20-36-10z"} fill="#fffdf5" />
              <rect x="6" width="104" height="66" rx="24" fill="#fffdf5" />
              {/* It fills up while they talk. No numbers, no hurry. */}
              <rect x="20" y="25" width="76" height="16" rx="8" fill="#d7e6f7" />
              <rect x="20" y="25" width="76" height="16" rx="8" fill="#ffb92e" className={cn("duo-fill", on && "is-on")} />
            </g>
          )}
        </svg>
      }
    >
      <div className="mt-auto" aria-live="polite">
        <p className="font-bold">{over ? "You both taught something!" : now.who}</p>
        <p className="mt-1 text-lg leading-snug">{over ? "Who learned the wildest thing?" : now.ask}</p>
      </div>
      <div className="mb-4 mt-3 flex min-h-[3.200rem] gap-2">
        <button type="button" className="duo-pick" onClick={() => (over ? setTurn(0) : on ? next() : (setOn(true), sfx.right()))}>
          {over ? "Go again" : on ? "All done talking" : now.go}
        </button>
      </div>
    </Card>
  );
}

// ---------- Ask each other

const ASKS: [who: "kid" | "grown", ask: string][] = [
  ["kid", "What's the hottest place you ever worked?"],
  ["grown", "What's something you can do that I can't?"],
  ["kid", "What did you want to be when you were my age?"],
  ["grown", "If you built a robot, what would it do first?"],
  ["kid", "What's something you fixed all by yourself?"],
  ["grown", "Who at school makes you laugh the most?"],
  ["kid", "What did you play when you were little?"],
  ["grown", "What do you want us to make together?"],
];
function Asks() {
  const [n, setN] = useState(0);
  const [who, ask] = ASKS[n];
  return (
    <div className="duo-deck">
      <h3 className="text-3xl">Ask each other</h3>
      <div key={n} className="duo-ask" data-who={who} aria-live="polite">
        <span>{who === "kid" ? "Kid asks" : "Grown-up asks"}</span>
        <p>{ask}</p>
      </div>
      <div className="flex items-center justify-center gap-3">
        <button type="button" className="little-btn little-btn-gold !text-xl" onClick={() => { if(n===ASKS.length-1) finishSyncTask("ask","Together"); setN((n+1)%ASKS.length); sfx.tick(); }}>
          {n===ASKS.length-1 ? "We took turns!" : "Next card"}
        </button>
        <SayButton text={`${who === "kid" ? "Kid asks" : "Grown-up asks"}. ${ask}`} label="Hear this card" />
      </div>
    </div>
  );
}

// ---------- A high five that takes two

const FINGERS = (
  <>
    <rect x="21" y="26" width="13" height="58" rx="6.500" transform="rotate(-10 27 84)" />
    <rect x="37" y="12" width="14" height="70" rx="7" transform="rotate(-2 44 82)" />
    <rect x="53" y="16" width="14" height="66" rx="7" transform="rotate(5 60 82)" />
    <rect x="68" y="33" width="12" height="50" rx="6" transform="rotate(13 74 82)" />
    <path d="M22 118 4 88c-4-7 5-14 11-8l14 15z" />
    <path d="M19 72q32-10 63 0v24q0 32-31 32T19 96z" />
  </>
);
const Hand = ({ skin, palm }: { skin: string; palm: string }) => (
  <svg viewBox="-4 4 104 132" aria-hidden>
    <g fill={skin} stroke={skin} strokeWidth="8" strokeLinejoin="round">
      {FINGERS}
    </g>
    <g fill={palm}>{FINGERS}</g>
    <path d="M31 84q18-7 41 2M33 100q14-6 28 12" fill="none" stroke={skin} strokeWidth="2.600" strokeLinecap="round" opacity=".6" />
  </svg>
);
const TOGETHER = 1500;
function HighFive() {
  const [down, setDown] = useState<number | null>(null);
  const [many, setMany] = useState(0);
  const [clap, setClap] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  const slap = (side: number) => {
    if (clap) return;
    clearTimeout(wait.current);
    if (down !== null && down !== side) {
      setDown(null);
      setClap(true);
      if (many===0) finishSyncTask("five","Together");
      setMany(many + 1);
      sfx.win();
      wait.current = setTimeout(() => setClap(false), 1300);
      return;
    }
    setDown(side);
    sfx.tick();
    wait.current = setTimeout(() => setDown(null), TOGETHER);
  };
  return (
    <div className="duo-five" data-clap={clap}>
      <h3 className="text-3xl">High five!</h3>
      <p className="mt-1 text-lg leading-snug" aria-live="polite">
        {clap ? "Boom! That's teamwork." : down !== null ? "Now the other hand. Quick!" : many ? `${many} high ${many === 1 ? "five" : "fives"}. Go again!` : "One hand each. Tap them together!"}
      </p>
      <div className="duo-hands">
        <button type="button" aria-label="Kid's hand" data-down={down === 0} onPointerDown={() => slap(0)} onClick={(e) => e.detail === 0 && slap(0)}>
          <Hand skin="#8a5436" palm="#e0a884" />
          <span>Kid</span>
        </button>
        <i key={many} aria-hidden />
        <button type="button" aria-label="Grown-up's hand" data-down={down === 1} onPointerDown={() => slap(1)} onClick={(e) => e.detail === 0 && slap(1)}>
          <Hand skin="#6f412a" palm="#cf9470" />
          <span>Grown-up</span>
        </button>
      </div>
    </div>
  );
}

export function Together() {
  return (
    <>
      <ul className="mt-10 grid gap-7 lg:grid-cols-3">
        <WarmSide />
        <PaperFan />
        <Teacher />
      </ul>
      <div className="mt-7 grid gap-7 lg:grid-cols-2">
        <Asks />
        <HighFive />
      </div>
    </>
  );
}
