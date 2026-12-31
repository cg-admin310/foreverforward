"use client";

// The pictures in a Littles class. A page or an answer names what to show
// (three dimes, a clock at half past 8, 23 as tens and ones) and this draws
// it. Everything is drawn here, so there's no image to load and it stays
// sharp at any size. Coins can be tapped to hear what they're worth.

import type { Coin, Kid, Show } from "@/lib/lula/little/classes";
import type { PicId } from "@/lib/lula/little/pics";
import { say } from "@/lib/lula/little/say";
import { ART, C, Face, Pic } from "./pics";

const W = 300;
const H = 180;
const P = ({
  id,
  x,
  y,
  s,
  className,
  delay,
}: {
  id: PicId;
  x: number;
  y: number;
  s: number;
  className?: string;
  delay?: number;
}) => (
  <svg
    x={x}
    y={y}
    width={s}
    height={s}
    viewBox="0 0 100 100"
    overflow="visible"
  >
    <g
      className={className}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
    >
      {ART[id]}
    </g>
  </svg>
);
const T = ({
  x,
  y,
  size,
  children,
  fill = C.navy,
  anchor = "middle",
}: {
  x: number;
  y: number;
  size: number;
  children: React.ReactNode;
  fill?: string;
  anchor?: "middle" | "start" | "end";
}) => (
  <text
    x={x}
    y={y}
    fontSize={size}
    fontWeight="800"
    textAnchor={anchor}
    fill={fill}
    fontFamily="var(--font-pop), system-ui, sans-serif"
  >
    {children}
  </text>
);

/* Coins */
export const CENTS: Record<Coin, number> = {
  penny: 1,
  nickel: 5,
  dime: 10,
  quarter: 25,
};
const COIN: Record<Coin, { r: number; face: string; rim: string }> = {
  penny: { r: 21, face: "#D0803F", rim: "#9C5526" },
  nickel: { r: 24, face: "#CDD3DC", rim: "#8892A2" },
  dime: { r: 18, face: "#DCE1E8", rim: "#8892A2" },
  quarter: { r: 28, face: "#CDD3DC", rim: "#8892A2" },
};
function Coins({
  coins,
  sum,
  plain,
}: {
  coins: Coin[];
  sum?: boolean;
  plain?: boolean;
}) {
  const per = coins.length > 5 ? Math.ceil(coins.length / 2) : coins.length;
  const rows = Math.ceil(coins.length / per);
  const gap = Math.min(62, (W - 30) / per);
  const top = (sum ? 70 : 84) - (rows - 1) * 34;
  // A few coins on their own are drawn bigger, so a kid can see which is which.
  const zoom =
    sum || rows > 1
      ? 1
      : per <= 2
        ? 1.6
        : per === 3
          ? 1.4
          : per === 4
            ? 1.15
            : 1;
  return (
    <>
      <g
        transform={`translate(${W / 2} ${top}) scale(${zoom}) translate(${-W / 2} ${-top})`}
      >
        {coins.map((k, i) => {
          const c = COIN[k];
          const row = Math.floor(i / per);
          const n = Math.min(per, coins.length - row * per);
          const x = W / 2 - ((n - 1) * gap) / 2 + (i % per) * gap;
          const y = top + row * 68;
          return (
            <g
              key={i}
              className="art-pop art-tap"
              style={{ animationDelay: `${i * 0.18}s` }}
              onClick={
                plain
                  ? undefined
                  : () =>
                      say(`A ${k}. ${CENTS[k]} cent${CENTS[k] > 1 ? "s" : ""}.`)
              }
            >
              <circle cx={x} cy={y + 3} r={c.r} fill={c.rim} />
              <circle cx={x} cy={y} r={c.r} fill={c.face} />
              <circle
                cx={x}
                cy={y}
                r={c.r - 4}
                fill="none"
                stroke={c.rim}
                strokeWidth="1.5"
                opacity="0.6"
              />
              <path
                d={`M${x - c.r * 0.55} ${y - c.r * 0.5}a${c.r * 0.8} ${c.r * 0.8} 0 0 1 ${c.r * 0.7} -${c.r * 0.3}`}
                stroke="#fff"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                opacity="0.7"
              />
              {!plain && (
                <T x={x} y={y + c.r * 0.3} size={c.r * 0.78}>
                  {CENTS[k]}¢
                </T>
              )}
              {rows === 1 && !plain && (
                <T x={x} y={y + c.r + 17} size={11.5}>
                  {k}
                </T>
              )}
            </g>
          );
        })}
      </g>
      {sum && (
        <g
          className="art-pop"
          style={{ animationDelay: `${coins.length * 0.18 + 0.2}s` }}
        >
          <rect
            x={W / 2 - 62}
            y={H - 44}
            width="124"
            height="38"
            rx="19"
            fill={C.navy}
          />
          <T x={W / 2} y={H - 17} size={25} fill="#fff">
            {coins.reduce((n, k) => n + CENTS[k], 0)}¢ in all
          </T>
        </g>
      )}
    </>
  );
}

/* A clock */
function Clock({ h, m, quiet }: { h: number; m: number; quiet?: boolean }) {
  const cx = 150;
  const cy = 76;
  const turn = (deg: number) =>
    ({
      "--to": `${deg}deg`,
      transformOrigin: `${cx}px ${cy}px`,
    }) as React.CSSProperties;
  return (
    <>
      <circle cx={cx} cy={cy + 4} r="70" fill="#B8402F" />
      <circle cx={cx} cy={cy} r="70" fill={C.red} />
      <circle cx={cx} cy={cy} r="60" fill={C.white} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return (
          <T
            key={i}
            x={cx + Math.sin(a) * 47}
            y={cy - Math.cos(a) * 47 + 5.5}
            size={(i + 1) % 3 === 0 ? 16 : 12.5}
          >
            {i + 1}
          </T>
        );
      })}
      <path
        d={`M${cx} ${cy}V${cy - 46}`}
        stroke={C.blue}
        strokeWidth="5"
        strokeLinecap="round"
        className="art-hand"
        style={turn(m * 6)}
      />
      <path
        d={`M${cx} ${cy}V${cy - 28}`}
        stroke={C.navy}
        strokeWidth="8"
        strokeLinecap="round"
        className="art-hand"
        style={turn((h % 12) * 30 + m * 0.5)}
      />
      <circle cx={cx} cy={cy} r="6" fill={C.navy} />
      {!quiet && (
        <>
          <rect
            x={cx - 44}
            y={H - 28}
            width="88"
            height="27"
            rx="13.5"
            fill={C.navy}
          />
          <T x={cx} y={H - 8} size={19} fill="#fff">
            {h}:{String(m).padStart(2, "0")}
          </T>
        </>
      )}
    </>
  );
}

/* Tens and ones */
function Blocks({ n, quiet }: { n: number; quiet?: boolean }) {
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const s = 11;
  const wide = tens * 17 + (ones ? 44 : 0);
  const x0 = 118 - wide / 2;
  const base = 132;
  return (
    <>
      {Array.from({ length: tens }, (_, t) => (
        <g
          key={t}
          className="art-pop"
          style={{ animationDelay: `${t * 0.14}s` }}
        >
          {Array.from({ length: 10 }, (_, k) => (
            <rect
              key={k}
              x={x0 + t * 17}
              y={base - (k + 1) * s}
              width={s + 2}
              height={s - 1}
              rx="2"
              fill={C.blue}
              stroke={C.navy}
              strokeWidth="1"
            />
          ))}
        </g>
      ))}
      {Array.from({ length: ones }, (_, k) => (
        <rect
          key={k}
          className="art-pop"
          style={{ animationDelay: `${tens * 0.14 + k * 0.08}s` }}
          x={x0 + tens * 17 + 12 + (k % 2) * 15}
          y={base - (Math.floor(k / 2) + 1) * (s + 2)}
          width={s + 2}
          height={s}
          rx="2"
          fill={C.gold}
          stroke={C.navy}
          strokeWidth="1"
        />
      ))}
      {tens > 0 && (
        <T x={x0 + (tens * 17) / 2 - 2} y={154} size={13} fill="#1F6F8C">
          {tens} {tens === 1 ? "ten" : "tens"}
        </T>
      )}
      {ones > 0 && (
        <T
          x={x0 + tens * 17 + 27}
          y={tens > 0 ? 171 : 154}
          size={13}
          fill="#9A6B00"
        >
          {ones} {ones === 1 ? "one" : "ones"}
        </T>
      )}
      <circle cx="246" cy="78" r="44" fill={C.white} />
      <T x={246} y={97} size={54}>
        {quiet ? "?" : n}
      </T>
    </>
  );
}

/* Pictures in a row, for first, next, last and for words that share a sound */
function Row({
  row,
  words,
  arrows,
}: {
  row: PicId[];
  words?: string[];
  arrows?: boolean;
}) {
  const n = row.length;
  const s = Math.min(92, (W - 20) / n - (arrows ? 22 : 8));
  const gap = s + (arrows ? 26 : 12);
  const x0 = W / 2 - ((n - 1) * gap) / 2;
  const y = (words ? 76 : 90) - s / 2;
  return (
    <>
      {row.map((id, i) => (
        <g
          key={i}
          className={words ? "art-tap" : undefined}
          onClick={words ? () => say(words[i]) : undefined}
        >
          <P
            id={id}
            x={x0 + i * gap - s / 2}
            y={y}
            s={s}
            className="art-pop"
            delay={i * 0.35}
          />
          {words && (
            <T x={x0 + i * gap} y={y + s + 26} size={n > 3 ? 15 : 19}>
              {words[i]}
            </T>
          )}
          {arrows && i < n - 1 && (
            <path
              d={`M${x0 + i * gap + s / 2 + 3} ${y + s / 2}h14m-6 -6 6 6-6 6`}
              stroke={C.navy}
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      ))}
    </>
  );
}

/* Words with the letters that team up lit up: "[sh]ell" */
function Words({ word, pic }: { word: string[]; pic?: PicId }) {
  const size = word.length > 2 ? 30 : word.length > 1 ? 40 : 54;
  const cx = pic ? 196 : W / 2;
  const lineH = size * 1.25;
  const y0 = H / 2 - ((word.length - 1) * lineH) / 2 + size * 0.34;
  return (
    <>
      {pic && <P id={pic} x={14} y={40} s={100} className="art-pop" />}
      {word.map((w, i) => (
        <text
          key={i}
          x={cx}
          y={y0 + i * lineH}
          fontSize={size}
          fontWeight="800"
          textAnchor="middle"
          fill={C.navy}
          fontFamily="var(--font-read), var(--font-pop), system-ui, sans-serif"
          className="art-pop"
          style={{ animationDelay: `${i * 0.3}s` }}
          letterSpacing="1.5"
        >
          {w.split(/(\[[^\]]+\])/).map((part, k) =>
            part.startsWith("[") ? (
              <tspan key={k} fill={C.red} textDecoration="underline">
                {part.slice(1, -1)}
              </tspan>
            ) : (
              part
            ),
          )}
        </text>
      ))}
    </>
  );
}

/* A ball that rolls as far as the push sends it */
function Roll({
  roll,
  floor = "smooth",
  pull,
  same,
}: {
  roll: 1 | 2 | 3;
  floor?: "smooth" | "carpet" | "grass";
  pull?: boolean;
  same?: boolean;
}) {
  const push = same ? 2 : roll;
  const dx = roll * 68;
  const ground = { smooth: "#E8CFA0", carpet: C.plum, grass: C.leaf }[floor];
  const from = pull ? 250 : 46;
  const dir = pull ? -1 : 1;
  return (
    <>
      <rect width={W} height="128" fill="#DDF0F7" />
      <rect y="128" width={W} height="52" fill={ground} />
      {floor === "carpet" &&
        Array.from({ length: 30 }, (_, i) => (
          <path
            key={i}
            d={`M${i * 10 + 4} 128v-5`}
            stroke="#6F529B"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ))}
      {floor === "grass" &&
        Array.from({ length: 30 }, (_, i) => (
          <path key={i} d={`M${i * 10 + 2} 129l3-9 3 9`} fill={C.green} />
        ))}
      {floor === "smooth" && (
        <path
          d="M30 150h60M140 162h80M210 146h50"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.6"
        />
      )}
      <path
        d={`M${from} 144h${dir * dx}`}
        stroke={C.navy}
        strokeWidth="3"
        strokeDasharray="2 8"
        strokeLinecap="round"
        opacity="0.5"
      />
      <path
        d={`M${from + dir * (dx + 22)} 92v36`}
        stroke={C.navy}
        strokeWidth="3"
      />
      <path
        d={`M${from + dir * (dx + 22)} 92h${dir * 20}l${dir * -6} 7 ${dir * 6} 7h${dir * -20}z`}
        fill={C.red}
      />
      <g className="art-pop">
        <path
          d={
            pull
              ? `M${from + 44} 74h-${14 + push * 8}m9 -8 -9 8 9 8`
              : `M${from - 40} 74h${14 + push * 8}m-9 -8 9 8-9 8`
          }
          stroke={C.red}
          strokeWidth={4 + push * 1.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <T
          x={pull ? W - 8 : 8}
          y={52}
          size={15}
          fill={C.red}
          anchor={pull ? "end" : "start"}
        >
          {pull
            ? "pull"
            : same
              ? "same push"
              : roll === 1
                ? "soft push"
                : roll === 3
                  ? "big push"
                  : "push"}
        </T>
      </g>
      <g
        className="art-roll"
        style={{ "--dx": `${dir * dx}px` } as React.CSSProperties}
      >
        <circle cx={from} cy="111" r="17" fill={C.orange} />
        <path d={`M${from - 17} 111a17 17 0 0 1 34 0`} fill={C.gold} />
        <circle cx={from - 6} cy="104" r="4" fill="#fff" opacity="0.7" />
      </g>
    </>
  );
}

/* The trip a drop of water takes */
function Cycle({ at }: { at: "up" | "cloud" | "rain" | "river" }) {
  const on = (k: string) => (at === k ? 1 : 0.28);
  const drop = (x: number, y: number, cls: string, d: number) => (
    <path
      key={`${x}${y}`}
      className={cls}
      style={{ animationDelay: `${d}s` }}
      d={`M${x} ${y - 7}c5 6 6 9 6 11a6 6 0 0 1-12 0c0-2 1-5 6-11z`}
      fill={C.blue}
    />
  );
  return (
    <>
      <rect width={W} height={H} fill="#D6EEF7" />
      <path d="M150 180c20-60 60-90 95-104 20 24 40 60 55 104z" fill={C.leaf} />
      <path d="M230 86c14 22 30 54 42 94h-40z" fill={C.green} opacity="0.6" />
      <path d="M0 140c20-6 40-6 60 0s40 6 60 0 40-6 62 0v40H0z" fill={C.blue} />
      <g className="art-spin" style={{ transformOrigin: "40px 36px" }}>
        <path
          d="m40 6 6 14 13-8-1 15 15 1-9 12 9 12-15 1 1 15-13-8-6 14-6-14-13 8 1-15-15-1 9-12-9-12 15-1-1-15 13 8z"
          fill={C.orange}
        />
      </g>
      <circle cx="40" cy="36" r="19" fill={C.gold} />
      <g opacity={on("up")}>
        <path
          d="M84 132C92 104 112 78 150 62m-13 -2 13 2-6 12"
          stroke={C.navy}
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1 8"
        />
        {at === "up" &&
          [0, 1, 2].map((i) => drop(66 + i * 24, 132, "art-rise", i * 0.5))}
      </g>
      <g
        opacity={at === "up" ? 0.28 : 1}
        className={at === "cloud" ? "art-puff" : undefined}
        style={{ transformOrigin: "214px 44px" }}
      >
        <ellipse
          cx="214"
          cy="50"
          rx="46"
          ry="17"
          fill={at === "rain" ? "#8D9BB5" : "#fff"}
        />
        <circle
          cx="194"
          cy="42"
          r="18"
          fill={at === "rain" ? "#8D9BB5" : "#fff"}
        />
        <circle
          cx="222"
          cy="34"
          r="23"
          fill={at === "rain" ? "#8D9BB5" : "#fff"}
        />
        <circle
          cx="246"
          cy="46"
          r="14"
          fill={at === "rain" ? "#8D9BB5" : "#fff"}
        />
      </g>
      {at === "rain" &&
        [0, 1, 2, 3].map((i) => drop(188 + i * 18, 76, "art-fall", i * 0.28))}
      <g opacity={on("river")}>
        <path
          d="M238 96c-18 20-8 34-30 46s-30 12-44 4"
          stroke={C.blue}
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M238 96c-18 20-8 34-30 46s-30 12-44 4"
          stroke="#fff"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeDasharray="6 14"
          className={at === "river" ? "art-flow" : undefined}
        />
      </g>
    </>
  );
}

/* A ruler with a pencil on it */
function Ruler({ inches }: { inches: number }) {
  const inch = 26;
  const x0 = 32;
  const end = x0 + inches * inch;
  return (
    <>
      <g className="art-slide">
        <path
          d={`M${x0} 62h${inches * inch - 22}l22 14-22 14H${x0}z`}
          fill={C.gold}
        />
        <path d={`M${end - 22} 62l22 14-22 14z`} fill={C.tan} />
        <path d={`M${end - 8} 71l8 5-8 5z`} fill={C.navy} />
        <rect x={x0} y="62" width="16" height="28" rx="3" fill={C.pink} />
        <rect x={x0 + 16} y="62" width="7" height="28" fill={C.gray} />
      </g>
      <path
        d={`M${x0} 52v62M${end} 52v62`}
        stroke={C.red}
        strokeWidth="2.5"
        strokeDasharray="5 5"
      />
      <rect
        x="18"
        y="114"
        width="264"
        height="42"
        rx="5"
        fill="#F7E3A6"
        stroke={C.brown}
        strokeWidth="2"
      />
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <path
            d={`M${x0 + i * inch} 114v14`}
            stroke={C.navy}
            strokeWidth="2.5"
          />
          {i < 9 && (
            <path
              d={`M${x0 + i * inch + inch / 2} 114v8`}
              stroke={C.navy}
              strokeWidth="1.5"
            />
          )}
          <T
            x={x0 + i * inch}
            y={147}
            size={14}
            fill={i === 0 || i === inches ? C.red : C.navy}
          >
            {i}
          </T>
        </g>
      ))}
      <rect
        x={W / 2 - 52}
        y="8"
        width="104"
        height="32"
        rx="16"
        fill={C.navy}
      />
      <T x={W / 2} y={31} size={19} fill="#fff">
        {inches} inches
      </T>
    </>
  );
}

/* Kids, drawn simply. A coat makes a doctor, a suit makes an astronaut. */
const SKIN = ["#F0C9A4", "#C98F5E", "#94582F", "#6E3F22"];
function Child({ x, k }: { x: number; k: Kid }) {
  const skin = SKIN[k.skin];
  const hair = k.skin === 0 ? "#6B4A2B" : "#2A1B14";
  const body =
    k.wear === "coat" ? "#fff" : k.wear === "suit" ? C.orange : k.shirt;
  const y = 150;
  return (
    <g>
      <path
        d={`M${x - 9} ${y - 30}v28M${x + 9} ${y - 30}v28`}
        stroke={k.wear === "suit" ? C.orange : C.navy}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d={`M${x - 14} ${y}h10M${x + 4} ${y}h10`}
        stroke={k.wear === "suit" ? "#fff" : C.red}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d={`M${x - 19} ${y - 62}${k.up ? "l-12 -22" : "l-10 26"}M${x + 19} ${y - 62}${k.up ? "l12 -22" : "l10 26"}`}
        stroke={body}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle
        cx={x + (k.up ? -31 : -29)}
        cy={y - (k.up ? 86 : 34)}
        r="5"
        fill={k.wear === "suit" ? "#fff" : skin}
      />
      <circle
        cx={x + (k.up ? 31 : 29)}
        cy={y - (k.up ? 86 : 34)}
        r="5"
        fill={k.wear === "suit" ? "#fff" : skin}
      />
      <rect
        x={x - 19}
        y={y - 70}
        width="38"
        height="46"
        rx="12"
        fill={body}
        stroke={k.wear === "coat" ? "#C9CFD8" : "none"}
        strokeWidth="1.5"
      />
      {k.wear === "coat" && (
        <path
          d={`M${x} ${y - 70}v46M${x - 9} ${y - 52}h-4m2-2v4`}
          stroke={C.red}
          strokeWidth="2"
          fill="none"
        />
      )}
      {k.wear === "coat" && (
        <path
          d={`M${x - 8} ${y - 70}c0 14 16 14 16 0`}
          stroke={C.navy}
          strokeWidth="2.5"
          fill="none"
        />
      )}
      {k.wear === "suit" && (
        <rect x={x - 9} y={y - 58} width="18" height="13" rx="3" fill="#fff" />
      )}
      {k.hair === "puffs" && (
        <>
          <circle cx={x - 20} cy={y - 100} r="11" fill={hair} />
          <circle cx={x + 20} cy={y - 100} r="11" fill={hair} />
        </>
      )}
      {k.hair === "braids" && (
        <path
          d={`M${x - 18} ${y - 92}v26M${x + 18} ${y - 92}v26`}
          stroke={hair}
          strokeWidth="7"
          strokeLinecap="round"
        />
      )}
      <circle cx={x} cy={y - 88} r="20" fill={skin} />
      <path
        d={
          k.hair === "short"
            ? `M${x - 20} ${y - 90}a20 20 0 0 1 40 0c-8-9-32-9-40 0z`
            : `M${x - 20} ${y - 88}a20 20 0 0 1 40 0c-6-13-34-13-40 0z`
        }
        fill={hair}
      />
      <circle cx={x - 7} cy={y - 87} r="2.6" fill={C.navy} />
      <circle cx={x + 7} cy={y - 87} r="2.6" fill={C.navy} />
      <path
        d={
          k.sad
            ? `M${x - 7} ${y - 76}c4-5 10-5 14 0`
            : `M${x - 8} ${y - 80}c4 7 12 7 16 0`
        }
        stroke={C.navy}
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
      {k.wear === "suit" && (
        <circle
          cx={x}
          cy={y - 88}
          r="27"
          fill="#BFE6F2"
          fillOpacity="0.1"
          stroke="#fff"
          strokeWidth="4"
        />
      )}
    </g>
  );
}
function Kids({
  kids,
  prop,
  night,
}: {
  kids: Kid[];
  prop?: "ball" | "swing" | "tower" | "fallen" | "cookie";
  night?: boolean;
}) {
  const n = kids.length;
  const gap = n > 2 ? 78 : prop ? 150 : 96;
  const x0 = W / 2 - ((n - 1) * gap) / 2;
  const block = (x: number, y: number, c: string, r = 0) => (
    <rect
      x={x}
      y={y}
      width="20"
      height="20"
      rx="3"
      fill={c}
      stroke={C.navy}
      strokeWidth="1.5"
      transform={`rotate(${r} ${x + 10} ${y + 10})`}
    />
  );
  return (
    <>
      <rect width={W} height={H} fill={night ? "#1B2550" : "#DDF0F7"} />
      {night &&
        [
          [30, 24, 9],
          [92, 46, 6],
          [150, 18, 11],
          [214, 40, 7],
          [268, 20, 9],
          [240, 78, 5],
          [58, 80, 5],
        ].map(([x, y, s], i) => (
          <path
            key={i}
            className="art-twinkle"
            style={{
              animationDelay: `${i * 0.4}s`,
              transformOrigin: `${x}px ${y}px`,
            }}
            d={`M${x} ${y - s}l${s * 0.3} ${s * 0.7} ${s * 0.7} ${s * 0.3}-${s * 0.7} ${s * 0.3}-${s * 0.3} ${s * 0.7}-${s * 0.3}-${s * 0.7}-${s * 0.7}-${s * 0.3} ${s * 0.7}-${s * 0.3}z`}
            fill="#FFE08A"
          />
        ))}
      <path
        d={`M0 150c60-10 240-10 ${W} 0v30H0z`}
        fill={night ? "#2F5D3A" : C.leaf}
      />
      {prop === "swing" && (
        <>
          <path
            d="M96 150 126 30h48l30 120"
            stroke={C.brown}
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <g className="art-swing" style={{ transformOrigin: "150px 30px" }}>
            <path d="M138 30v78M162 30v78" stroke={C.navy} strokeWidth="2.5" />
            <rect x="132" y="106" width="36" height="8" rx="3" fill={C.red} />
          </g>
        </>
      )}
      {kids.map((k, i) => (
        <g
          key={i}
          className="art-pop"
          style={{ animationDelay: `${i * 0.25}s` }}
        >
          <g
            transform={`translate(${x0 + i * gap} 152) scale(1.2) translate(${-(x0 + i * gap)} -152)`}
          >
            <Child x={x0 + i * gap} k={k} />
          </g>
        </g>
      ))}
      {prop === "ball" && (
        <g className="art-bounce">
          <circle cx={W / 2} cy="136" r="15" fill={C.red} />
          <path d={`M${W / 2 - 15} 136a15 15 0 0 1 30 0`} fill={C.gold} />
        </g>
      )}
      {prop === "tower" && (
        <g className="art-pop" style={{ animationDelay: "0.5s" }}>
          {block(140, 132, C.blue)}
          {block(140, 112, C.gold)}
          {block(140, 92, C.red)}
          {block(140, 72, C.green)}
        </g>
      )}
      {prop === "fallen" && (
        <g className="art-pop" style={{ animationDelay: "0.5s" }}>
          {block(118, 134, C.blue, 12)}
          {block(146, 136, C.gold, -20)}
          {block(170, 133, C.red, 34)}
          {block(138, 114, C.green, 50)}
        </g>
      )}
      {prop === "cookie" && (
        <P
          id="cookie"
          x={W / 2 - 22}
          y={96}
          s={44}
          className="art-pop"
          delay={0.5}
        />
      )}
    </>
  );
}

/* A place, with animals and things put in it */
type PlaceId = "desert" | "sea" | "reef" | "pond" | "night" | "grass" | "room";
function Place({
  place,
  put,
}: {
  place: PlaceId;
  put: [PicId, number, number, number][];
}) {
  return (
    <>
      {place === "desert" && (
        <>
          <rect width={W} height={H} fill="#FCE3B0" />
          <circle cx="250" cy="40" r="24" fill={C.gold} />
          <path
            d="M0 128c50-26 100-10 150 0s100-22 150-6v58H0z"
            fill="#E9B872"
          />
          <path d="M0 152c70-14 150 8 300-6v34H0z" fill="#DDA45A" />
        </>
      )}
      {place === "sea" && (
        <>
          <rect width={W} height={H} fill="#BFE6F2" />
          <rect y="46" width={W} height="134" fill={C.blue} />
          <rect y="110" width={W} height="70" fill="#2B7FA3" />
          <path
            d="M0 46c20-8 40-8 60 0s40 8 60 0 40-8 60 0 40 8 60 0 40-8 60 0v10H0z"
            fill={C.blue}
          />
          {[40, 130, 260].map((x, i) => (
            <circle
              key={x}
              className="art-rise"
              style={{ animationDelay: `${i * 0.7}s` }}
              cx={x}
              cy="150"
              r="5"
              fill="#fff"
              opacity="0.6"
            />
          ))}
        </>
      )}
      {place === "reef" && (
        <>
          <rect width={W} height={H} fill="#5CC0D6" />
          <path d="M0 150c60-14 240-14 300 0v30H0z" fill="#F1D9A0" />
          <path
            d="M20 150c0-30 10-40 14-60 6 20 4 30 10 60zM250 152c0-24 8-34 12-50 6 18 6 28 12 50z"
            fill={C.green}
          />
          {[70, 180, 230].map((x, i) => (
            <circle
              key={x}
              className="art-rise"
              style={{ animationDelay: `${i * 0.6}s` }}
              cx={x}
              cy="140"
              r="4.5"
              fill="#fff"
              opacity="0.7"
            />
          ))}
        </>
      )}
      {place === "pond" && (
        <>
          <rect width={W} height={H} fill="#DDF0F7" />
          <rect y="86" width={W} height="94" fill={C.leaf} />
          <ellipse cx="170" cy="138" rx="112" ry="34" fill={C.blue} />
          <ellipse cx="150" cy="130" rx="40" ry="8" fill="#fff" opacity="0.3" />
        </>
      )}
      {place === "night" && (
        <>
          <rect width={W} height={H} fill="#1B2550" />
          {[
            [24, 30],
            [80, 16],
            [136, 44],
            [200, 20],
            [272, 36],
            [246, 84],
            [50, 96],
          ].map(([x, y], i) => (
            <circle
              key={i}
              className="art-twinkle"
              style={{
                animationDelay: `${i * 0.35}s`,
                transformOrigin: `${x}px ${y}px`,
              }}
              cx={x}
              cy={y}
              r={i % 2 ? 2.5 : 3.8}
              fill="#FFE08A"
            />
          ))}
        </>
      )}
      {place === "grass" && (
        <>
          <rect width={W} height={H} fill="#DDF0F7" />
          <ellipse cx="60" cy="34" rx="34" ry="12" fill="#fff" />
          <ellipse cx="236" cy="50" rx="28" ry="10" fill="#fff" />
          <path d="M0 132c80-16 220-16 300 0v48H0z" fill={C.leaf} />
        </>
      )}
      {place === "room" && (
        <>
          <rect width={W} height={H} fill="#FBE9C9" />
          <rect y="136" width={W} height="44" fill="#D9A56A" />
          <rect
            x="206"
            y="24"
            width="64"
            height="54"
            rx="4"
            fill="#BFE6F2"
            stroke={C.brown}
            strokeWidth="5"
          />
          <path d="M238 24v54M206 51h64" stroke={C.brown} strokeWidth="3" />
        </>
      )}
      {put.map(([id, x, y, s], i) => (
        <P
          key={i}
          id={id}
          x={x}
          y={y}
          s={s}
          className={
            place === "sea" || place === "reef" ? "art-bob" : "art-pop"
          }
          delay={i * 0.3}
        />
      ))}
    </>
  );
}

/* A rocket going around the Earth */
function Orbit() {
  return (
    <>
      <rect width={W} height={H} fill="#141B3F" />
      {[
        [20, 24],
        [66, 150],
        [110, 20],
        [226, 16],
        [280, 60],
        [262, 156],
        [30, 96],
      ].map(([x, y], i) => (
        <circle
          key={i}
          className="art-twinkle"
          style={{
            animationDelay: `${i * 0.35}s`,
            transformOrigin: `${x}px ${y}px`,
          }}
          cx={x}
          cy={y}
          r={i % 2 ? 2 : 3.2}
          fill="#FFE08A"
        />
      ))}
      <ellipse
        cx="150"
        cy="90"
        rx="112"
        ry="62"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeDasharray="3 9"
        opacity="0.5"
      />
      <circle cx="150" cy="90" r="42" fill={C.blue} />
      <path
        d="M124 70c10-10 26-6 28 6s-10 12-8 22-14 8-20 0-8-20 0-28zM166 96c8-6 20-2 20 8s-10 16-18 12-8-14-2-20z"
        fill={C.leaf}
      />
      <path
        d="M118 104c12 6 20 4 28-2"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.5"
        fill="none"
      />
      <g className="art-orbit">
        <svg
          x="-22"
          y="-22"
          width="44"
          height="44"
          viewBox="0 0 100 100"
          overflow="visible"
        >
          <g transform="rotate(90 50 50)">{ART.rocket}</g>
        </svg>
      </g>
    </>
  );
}

const LABEL = (s: Exclude<Show, string>): string => {
  if ("coins" in s) return `${s.coins.join(", ")}`;
  if ("clock" in s)
    return s.quiet
      ? "A clock"
      : `A clock showing ${s.clock[0]}:${String(s.clock[1]).padStart(2, "0")}`;
  if ("blocks" in s)
    return `${Math.floor(s.blocks / 10)} tens and ${s.blocks % 10} ones`;
  if ("row" in s) return s.words?.join(", ") ?? "";
  if ("word" in s) return s.word.join(", ").replace(/[[\]]/g, "");
  if ("ruler" in s) return `A pencil that is ${s.ruler} inches long on a ruler`;
  return "";
};

/** Draws what a page or an answer asks for. */
export function ClassArt({
  art,
  className,
  grow,
}: {
  art: Show;
  className?: string;
  grow?: boolean;
}) {
  if (typeof art === "string")
    return (
      <Pic
        id={art}
        className={`${grow ? "little-grow " : ""}aspect-square ${className ?? ""}`}
      />
    );
  if ("face" in art)
    return (
      <Face
        mood={art.face}
        className={`${grow ? "little-grow " : ""}aspect-square ${className ?? ""}`}
      />
    );
  const label = LABEL(art);
  const full =
    "place" in art ||
    "kids" in art ||
    "orbit" in art ||
    "cycle" in art ||
    "roll" in art;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`class-art ${full ? "class-art-full " : ""}${className ?? ""}`}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
    >
      {"coins" in art && <Coins {...art} />}
      {"clock" in art && (
        <Clock h={art.clock[0]} m={art.clock[1]} quiet={art.quiet} />
      )}
      {"blocks" in art && <Blocks n={art.blocks} quiet={art.quiet} />}
      {"row" in art && <Row {...art} />}
      {"word" in art && <Words {...art} />}
      {"roll" in art && <Roll {...art} />}
      {"cycle" in art && <Cycle at={art.cycle} />}
      {"ruler" in art && <Ruler inches={art.ruler} />}
      {"kids" in art && <Kids {...art} />}
      {"place" in art && <Place {...art} />}
      {"orbit" in art && <Orbit />}
    </svg>
  );
}
