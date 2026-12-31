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
      {k.scared ? (
        <ellipse cx={x} cy={y - 77} rx="4" ry="5" fill={C.navy} />
      ) : (
        <path
          d={
            k.mad
              ? `M${x - 6} ${y - 76}h12`
              : k.sad
                ? `M${x - 7} ${y - 76}c4-5 10-5 14 0`
                : `M${x - 8} ${y - 80}c4 7 12 7 16 0`
          }
          stroke={C.navy}
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {(k.mad || k.scared) && (
        <path
          d={
            k.mad
              ? `M${x - 12} ${y - 95}l8 4M${x + 12} ${y - 95}l-8 4`
              : `M${x - 11} ${y - 93}l7-3M${x + 11} ${y - 93}l-7-3`
          }
          stroke={C.navy}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {k.cry && (
        <path
          className="art-fall"
          d={`M${x + 9} ${y - 84}c3 4 4 6 4 7a4 4 0 0 1-8 0c0-1 1-3 4-7z`}
          fill={C.blue}
        />
      )}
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
  // One kid with a thing stands beside it, not on it.
  const x0 = n === 1 && prop ? 84 : W / 2 - ((n - 1) * gap) / 2;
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

/* A seed waking up, a plant chasing light, a garden in a jar */
type GrowAt =
  | "seed"
  | "wet"
  | "root"
  | "sprout"
  | "sun"
  | "pale"
  | "lean"
  | "jar"
  | "jars"
  | "air";
const leafAt = (x: number, y: number, r: number, fill: string, s = 1) => (
  <ellipse
    cx={x}
    cy={y}
    rx={15 * s}
    ry={7 * s}
    fill={fill}
    transform={`rotate(${r} ${x} ${y})`}
  />
);
function Jar({ x, labels }: { x: number; labels?: boolean }) {
  return (
    <g>
      <rect
        x={x - 28}
        y="70"
        width="56"
        height="90"
        rx="9"
        fill="#EEF9FC"
        stroke="#8FC3D2"
        strokeWidth="3"
      />
      <path
        d={`M${x - 25} 96h50v54a8 8 0 0 1-8 8h-34a8 8 0 0 1-8-8z`}
        fill={C.blue}
        opacity="0.55"
      />
      {[-12, 0, 12].map((dx, i) => (
        <path
          key={i}
          className="art-growdown"
          style={{ animationDelay: `${0.3 + i * 0.2}s` }}
          d={`M${x + dx} 72c-5 14 6 22 0 34s4 18-1 ${24 + i * 4}`}
          stroke="#FFF6DC"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <rect x={x - 31} y="64" width="62" height="9" rx="4" fill="#8FC3D2" />
      <g className="art-pop" style={{ animationDelay: "0.5s" }}>
        {leafAt(x - 16, 54, -50, C.green, 1.3)}
        {leafAt(x + 16, 54, 50, C.green, 1.3)}
        {leafAt(x, 46, 90, C.leaf, 1.5)}
        {leafAt(x - 8, 56, -70, C.leaf, 1.1)}
        {leafAt(x + 8, 56, 70, C.leaf, 1.1)}
      </g>
      {labels && (
        <>
          <path
            d={`M${x + 34} 84h26M${x + 34} 128h26`}
            stroke={C.navy}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <T x={x + 66} y={89} size={15} anchor="start">
            air
          </T>
          <T x={x + 66} y={133} size={15} anchor="start">
            water
          </T>
        </>
      )}
    </g>
  );
}
function Grow({ at }: { at: GrowAt }) {
  if (at === "jar" || at === "air" || at === "jars")
    return (
      <>
        <rect width={W} height={H} fill="#D6EEF7" />
        {at === "jars" ? (
          <>
            <circle cx="262" cy="34" r="20" fill={C.gold} />
            <path d="M0 160h300v20H0z" fill={C.gray} />
            <path d="M0 152h300v10H0z" fill="#7C8598" />
            {[70, 150, 230].map((x) => (
              <Jar key={x} x={x} />
            ))}
          </>
        ) : (
          <>
            <path d="M0 160h300v20H0z" fill={C.tan} />
            <Jar x={at === "air" ? 112 : 150} labels={at === "air"} />
          </>
        )}
      </>
    );
  if (at === "pale" || at === "lean") {
    const pale = at === "pale";
    return (
      <>
        <rect width={W} height={H} fill={pale ? "#4B5270" : "#F7E7C9"} />
        {!pale && (
          <>
            <rect x="206" y="18" width="78" height="92" rx="6" fill="#fff" />
            <rect x="212" y="24" width="66" height="80" fill="#BFE6F2" />
            <circle cx="252" cy="52" r="17" fill={C.gold} />
            <path d="M245 24v80M212 64h66" stroke="#fff" strokeWidth="4" />
          </>
        )}
        <path d="M0 158h300v22H0z" fill={pale ? "#353B55" : C.tan} />
        <path d="M96 118h56l-8 42h-40z" fill={C.red} />
        <path d="M92 112h64v10H92z" fill="#B63F31" />
        <g className="art-growup">
          {pale ? (
            <>
              <path
                d="M124 114c-4-30 22-40 14-66s14-30 20-36"
                stroke="#E9E6A6"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
              />
              {leafAt(164, 12, -30, "#E3E08F", 0.7)}
              {leafAt(132, 50, 200, "#E3E08F", 0.6)}
              {leafAt(146, 80, 10, "#E3E08F", 0.6)}
            </>
          ) : (
            <>
              <path
                d="M124 114c0-30 14-48 44-58"
                stroke={C.green}
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
              />
              {leafAt(178, 50, -20, C.leaf, 1.3)}
              {leafAt(160, 72, 30, C.green, 1.1)}
              {leafAt(140, 70, 200, C.leaf, 1.1)}
              {leafAt(132, 94, 20, C.green, 1)}
            </>
          )}
        </g>
      </>
    );
  }
  const fat = at !== "seed";
  const up = at === "sprout" || at === "sun";
  return (
    <>
      <rect width={W} height="100" fill="#D6EEF7" />
      <rect y="98" width={W} height="82" fill={C.brown} />
      <path d="M0 94c50-6 250-6 300 0v10H0z" fill={C.leaf} />
      {[
        [40, 130],
        [84, 160],
        [222, 124],
        [262, 156],
        [200, 166],
        [58, 112],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill="#6E4428" />
      ))}
      {at === "sun" && (
        <>
          <g className="art-spin" style={{ transformOrigin: "50px 38px" }}>
            <path
              d="m50 8 6 14 13-8-1 15 15 1-9 12 9 12-15 1 1 15-13-8-6 14-6-14-13 8 1-15-15-1 9-12-9-12 15-1-1-15 13 8z"
              fill={C.orange}
            />
          </g>
          <circle cx="50" cy="38" r="19" fill={C.gold} />
          <path
            className="art-flow"
            d="M76 44l48 12M72 54l56 22"
            stroke={C.gold}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="6 8"
          />
        </>
      )}
      {at === "wet" &&
        [0, 1, 2].map((i) => (
          <path
            key={i}
            className="art-fall"
            style={{ animationDelay: `${i * 0.3}s` }}
            d={`M${128 + i * 22} 44c5 6 6 9 6 11a6 6 0 0 1-12 0c0-2 1-5 6-11z`}
            fill={C.blue}
          />
        ))}
      {(at === "root" || up) && (
        <path
          className="art-growdown"
          d="M150 142c-8 10 6 16-2 26-3 4-2 8 0 12"
          stroke="#FFF6DC"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {up && (
        <g className="art-growup" style={{ animationDelay: "0.9s" }}>
          <path
            d={`M150 126V${at === "sun" ? 52 : 66}`}
            stroke={C.green}
            strokeWidth="6"
            strokeLinecap="round"
          />
          {leafAt(
            134,
            at === "sun" ? 50 : 64,
            200,
            C.leaf,
            at === "sun" ? 1.5 : 1.1,
          )}
          {leafAt(
            166,
            at === "sun" ? 50 : 64,
            -20,
            C.green,
            at === "sun" ? 1.5 : 1.1,
          )}
          {at === "sun" && leafAt(164, 84, -10, C.leaf, 1.1)}
          {at === "sun" && leafAt(136, 96, 190, C.green, 1.1)}
        </g>
      )}
      <ellipse
        className={at === "wet" ? "art-puff" : undefined}
        style={{ transformOrigin: "150px 134px" }}
        cx="150"
        cy="134"
        rx={fat ? 18 : 13}
        ry={fat ? 13 : 9}
        fill="#D9A866"
      />
      <path
        d={fat ? "M150 122l-4 7 6 5-5 7 3 6" : "M142 134c5-4 11-4 16 0"}
        stroke={C.brown}
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      {at === "seed" && (
        <T x={186} y={124} size={15} fill="#F3E6C8">
          z z z
        </T>
      )}
    </>
  );
}

/* A computer getting hot, and the fan that cools it */
type PcAt = "rub" | "hot" | "slow" | "warm" | "fan" | "far" | "center" | "job";
const heat = (x: number, y: number, d: number) => (
  <path
    key={`${x}-${y}`}
    className="art-heat"
    style={{ animationDelay: `${d}s` }}
    d={`M${x} ${y}c-6-6 6-10 0-16s6-10 0-16`}
    stroke={C.red}
    strokeWidth="4"
    fill="none"
    strokeLinecap="round"
  />
);
const Rack = ({ x, d }: { x: number; d: number }) => (
  <g>
    <rect x={x} y="30" width="54" height="122" rx="6" fill={C.navy} />
    {[0, 1, 2, 3, 4].map((i) => (
      <g key={i}>
        <rect
          x={x + 6}
          y={38 + i * 22}
          width="42"
          height="16"
          rx="3"
          fill="#3A4A85"
        />
        <circle
          className="art-blink"
          style={{ animationDelay: `${d + i * 0.23}s` }}
          cx={x + 14}
          cy={46 + i * 22}
          r="3.5"
          fill={i % 2 ? C.gold : "#7BE08A"}
        />
        <path
          d={`M${x + 24} ${46 + i * 22}h18`}
          stroke="#6878B8"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    ))}
  </g>
);
function Laptop({
  hot,
  children,
}: {
  hot?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <g>
      <rect x="94" y="42" width="112" height="76" rx="9" fill={C.navy} />
      <rect x="101" y="49" width="98" height="62" rx="4" fill="#33437F" />
      <path d="M78 118h144l12 16H66z" fill="#C9CFDA" />
      <path
        d="M132 124h36"
        stroke={C.gray}
        strokeWidth="4"
        strokeLinecap="round"
      />
      {children ?? (
        <g>
          <path
            d="M136 62v36M146 62v36M156 62v36M166 62v36M132 68h36M132 80h36M132 92h36"
            stroke={C.gold}
            strokeWidth="2.5"
          />
          <rect
            x="136"
            y="66"
            width="28"
            height="28"
            rx="4"
            fill={hot ? C.red : C.sky}
          />
        </g>
      )}
    </g>
  );
}
function Machine({ at }: { at: PcAt }) {
  if (at === "rub")
    return (
      <>
        <rect width={W} height={H} fill="#FFE9C9" />
        {[118, 150, 182].map((x, i) => heat(x, 58, i * 0.4))}
        <P id="mitten" x={72} y={62} s={96} />
        <g className="art-rub">
          <g transform="translate(300 0) scale(-1 1)">
            <P id="mitten" x={72} y={74} s={96} />
          </g>
        </g>
      </>
    );
  if (at === "fan")
    return (
      <>
        <rect width={W} height={H} fill="#E9EEF5" />
        <rect x="92" y="26" width="116" height="128" rx="14" fill="#C9CFDA" />
        <circle cx="150" cy="90" r="48" fill={C.navy} />
        <g className="art-fan">
          {[0, 90, 180, 270].map((r) => (
            <path
              key={r}
              d="M150 90c-6-22 4-40 22-40 4 16-4 32-22 40z"
              fill={C.sky}
              transform={`rotate(${r} 150 90)`}
            />
          ))}
        </g>
        <circle cx="150" cy="90" r="9" fill={C.gold} />
        {[58, 90, 122].map((y, i) => (
          <g key={y}>
            <path
              className="art-flow"
              d={`M14 ${y}h56`}
              stroke={C.blue}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="8 12"
              style={{
                animationDirection: "reverse",
                animationDelay: `${i * 0.2}s`,
              }}
            />
            <path
              d={`M66 ${y - 8}l10 8-10 8`}
              stroke={C.blue}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="art-flow"
              d={`M222 ${y}h56`}
              stroke={C.red}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="8 12"
              style={{
                animationDirection: "reverse",
                animationDelay: `${i * 0.2}s`,
              }}
            />
            <path
              d={`M274 ${y - 8}l10 8-10 8`}
              stroke={C.red}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
        <T x={46} y={168} size={14} fill="#2B7FA0">
          cool air in
        </T>
        <T x={250} y={168} size={14} fill={C.red}>
          warm air out
        </T>
      </>
    );
  if (at === "far")
    return (
      <>
        <rect width={W} height={H} fill="#D6EEF7" />
        <path d="M0 150c60-10 240-10 300 0v30H0z" fill={C.leaf} />
        <P id="house" x={8} y={70} s={84} />
        <rect x="214" y="52" width="72" height="100" rx="5" fill={C.gray} />
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2].map((c) => (
            <rect
              key={`${r}${c}`}
              className="art-blink"
              style={{ animationDelay: `${(r + c) * 0.25}s` }}
              x={222 + c * 20}
              y={62 + r * 20}
              width="14"
              height="10"
              rx="2"
              fill={C.gold}
            />
          )),
        )}
        <path
          className="art-flow"
          d="M232 60C200 6 100 6 60 84"
          stroke={C.navy}
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeDasharray="4 10"
        />
        <g className="art-bob">
          <circle cx="146" cy="34" r="19" fill={C.red} />
          <path d="M140 24v20l17-10z" fill="#fff" />
        </g>
      </>
    );
  if (at === "center" || at === "job")
    return (
      <>
        <rect width={W} height={H} fill="#DCE4F0" />
        <path d="M0 152h300v28H0z" fill="#B9C3D6" />
        {(at === "job" ? [14, 78, 142] : [24, 90, 156, 222]).map((x, i) => (
          <Rack key={x} x={x} d={i * 0.3} />
        ))}
        {at === "job" && (
          <Child
            x={250}
            k={{ skin: 2, shirt: C.green, hair: "puffs", up: true }}
          />
        )}
      </>
    );
  return (
    <>
      <rect width={W} height={H} fill={at === "hot" ? "#FFE9C9" : "#E9EEF5"} />
      <path
        d="M0 150h300v30H0z"
        fill={at === "hot" ? "#F1CFA0" : "#CBD3E0"}
        opacity="0.7"
      />
      {at === "warm" && (
        <ellipse
          className="art-puff"
          style={{ transformOrigin: "150px 84px" }}
          cx="150"
          cy="84"
          rx="108"
          ry="68"
          fill={C.red}
          opacity="0.28"
        />
      )}
      {at === "hot" && [124, 150, 176].map((x, i) => heat(x, 36, i * 0.4))}
      {at === "hot" && (
        <path
          d="M22 96l22-6-8 12 24-6M278 96l-22-6 8 12-24-6"
          stroke={C.gold}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <Laptop hot={at !== "slow"}>
        {at === "slow" ? (
          <P id="turtle" x={122} y={52} s={56} className="art-bob" />
        ) : undefined}
      </Laptop>
      {at === "slow" && (
        <>
          <rect
            x="246"
            y="30"
            width="16"
            height="92"
            rx="8"
            fill="#fff"
            stroke={C.navy}
            strokeWidth="2.5"
          />
          <rect x="250" y="44" width="8" height="78" rx="4" fill={C.red} />
          <circle
            cx="254"
            cy="128"
            r="14"
            fill={C.red}
            stroke={C.navy}
            strokeWidth="2.5"
          />
          <T x={254} y={164} size={14} fill={C.red}>
            too hot
          </T>
        </>
      )}
    </>
  );
}

/* A robot following its steps on a grid. F is forward, L and R are turns, ? is a missing step. */
const CELL = 36;
const cx = (c: number) => 32 + c * CELL;
const cy = (r: number) => 30 + r * CELL;
const ARROW = {
  F: "M0 9V-9m-6 6 6-6 6 6",
  R: "M-6 9V0a5 5 0 0 1 5-5h7m-5-5 5 5-5 5",
  L: "M6 9V0a5 5 0 0 0-5-5h-7m5-5-5 5 5 5",
};
function Robot({
  robot,
  goal,
  wall,
  bug,
}: {
  robot: string;
  goal?: [number, number];
  wall?: [number, number];
  bug?: number;
}) {
  const steps = robot.split("");
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  let c = 0,
    r = 0,
    d = 0;
  const pts: [number, number][] = [[0, 0]];
  for (const s of steps) {
    if (s === "?") break;
    if (s === "L") d = (d + 3) % 4;
    else if (s === "R") d = (d + 1) % 4;
    else {
      // A wall stops it where it stands.
      if (wall && c + dirs[d][0] === wall[0] && r + dirs[d][1] === wall[1])
        break;
      c += dirs[d][0];
      r += dirs[d][1];
      pts.push([c, r]);
    }
  }
  const path = `M${pts.map(([a, b]) => `${cx(a)} ${cy(b)}`).join("L")}${pts.length === 1 ? `L${cx(0)} ${cy(0)}` : ""}`;
  const n = steps.length;
  const two = n > 3;
  const hs = two ? 15 : 17;
  const won = !!goal && goal[0] === c && goal[1] === r;
  return (
    <>
      <rect width={W} height={H} fill="#EAF4F8" />
      <g transform="translate(-6 8) scale(1.22)">
        <rect
          x="14"
          y="12"
          width={CELL * 5}
          height={CELL * 3}
          rx="8"
          fill="#fff"
        />
        {[1, 2, 3, 4].map((i) => (
          <path
            key={`v${i}`}
            d={`M${14 + i * CELL} 12v${CELL * 3}`}
            stroke="#CFE2EA"
            strokeWidth="2"
          />
        ))}
        {[1, 2].map((i) => (
          <path
            key={`h${i}`}
            d={`M14 ${12 + i * CELL}h${CELL * 5}`}
            stroke="#CFE2EA"
            strokeWidth="2"
          />
        ))}
        {wall && (
          <g>
            <rect
              x={cx(wall[0]) - 16}
              y={cy(wall[1]) - 16}
              width="32"
              height="32"
              rx="4"
              fill={C.brown}
            />
            <path
              d={`M${cx(wall[0]) - 16} ${cy(wall[1]) - 5}h32M${cx(wall[0]) - 16} ${cy(wall[1]) + 6}h32M${cx(wall[0])} ${cy(wall[1]) - 16}v11M${cx(wall[0]) - 8} ${cy(wall[1]) - 5}v11M${cx(wall[0]) + 8} ${cy(wall[1]) - 5}v11M${cx(wall[0])} ${cy(wall[1]) + 6}v10`}
              stroke={C.tan}
              strokeWidth="2"
            />
          </g>
        )}
        {goal && (
          <P
            id="star"
            x={cx(goal[0]) - 14}
            y={cy(goal[1]) - 14}
            s={28}
            className="art-bob"
          />
        )}
        <path
          d={path}
          stroke={C.blue}
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="2 9"
        />
        <g className="art-drive" style={{ offsetPath: `path("${path}")` }}>
          <path
            d="M0-13v-7"
            stroke={C.navy}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="0" cy="-21" r="3.5" fill={C.red} />
          <rect x="-13" y="-13" width="26" height="24" rx="7" fill={C.plum} />
          <circle cx="-5" cy="-3" r="4" fill="#fff" />
          <circle cx="5" cy="-3" r="4" fill="#fff" />
          <circle cx="-5" cy="-3" r="1.8" fill={C.navy} />
          <circle cx="5" cy="-3" r="1.8" fill={C.navy} />
          <path
            d={steps.includes("?") || wall ? "M-5 6h10" : "M-5 4c3 4 7 4 10 0"}
            stroke="#fff"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
          {(steps.includes("?") || wall) && (
            <text
              x="16"
              y="-14"
              fontSize="20"
              fontWeight="800"
              fill={C.red}
              className="art-pop"
              style={{ animationDelay: "3s" }}
            >
              {wall ? "!" : "?"}
            </text>
          )}
        </g>
        {won && (
          <P
            id="star"
            x={cx(c) + 6}
            y={cy(r) - 34}
            s={22}
            className="art-pop"
            delay={3}
          />
        )}
      </g>
      {steps.map((s, i) => {
        const col = two ? i % 2 : 0;
        const row = two ? Math.floor(i / 2) : i;
        const x = (two ? 250 : 264) + col * 34;
        const y = 40 + row * 46;
        const missing = s === "?";
        return (
          <g
            key={i}
            className="art-pop"
            style={{ animationDelay: `${i * 0.2}s` }}
          >
            <rect
              x={x - hs}
              y={y - hs}
              width={hs * 2}
              height={hs * 2}
              rx="9"
              fill={i === bug ? "#FBD0D0" : missing ? "none" : C.gold}
              stroke={missing || i === bug ? C.red : C.navy}
              strokeWidth="2.5"
              strokeDasharray={missing ? "5 4" : undefined}
            />
            {missing ? (
              <T x={x} y={y + 7} size={20} fill={C.red}>
                ?
              </T>
            ) : (
              <path
                d={ARROW[s as "F" | "L" | "R"]}
                transform={`translate(${x} ${y})`}
                stroke={C.navy}
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <circle cx={x - hs + 2} cy={y - hs + 2} r="8" fill={C.navy} />
            <T x={x - hs + 2} y={y - hs + 5.5} size={10} fill="#fff">
              {i + 1}
            </T>
            {i === bug && <P id="ladybug" x={x + 4} y={y + 2} s={20} />}
          </g>
        );
      })}
    </>
  );
}

/* Socks then shoes, or the silly way round */
const SOCK = "M10 0h20v28c0 4 2 6 8 8 8 3 8 14-2 14H18c-6 0-8-4-8-10z";
const SHOE = "M4 22c0-10 4-14 12-14h8l8 10c10 2 18 4 18 12v6H4z";
function Wear({ way }: { way: "right" | "wrong" }) {
  const num = (x: number, n: number) => (
    <>
      <circle cx={x} cy="26" r="13" fill={C.navy} />
      <T x={x} y={32} size={16} fill="#fff">
        {n}
      </T>
    </>
  );
  return way === "right" ? (
    <>
      <rect width={W} height={H} fill="#FFF3D6" />
      {num(78, 1)}
      {num(214, 2)}
      <g className="art-pop" transform="translate(48 50) scale(1.5)">
        <path d={SOCK} fill={C.pink} />
        <path d="M10 0h20v8H10z" fill={C.plum} />
      </g>
      <path
        d="M120 96h28m-10-9 10 9-10 9"
        stroke={C.navy}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g
        className="art-pop"
        style={{ animationDelay: "0.4s" }}
        transform="translate(166 62) scale(1.7)"
      >
        <path d={SHOE} fill={C.red} />
        <path d="M4 36h46v6H4z" fill={C.navy} />
        <path
          d="M22 14l6 6M27 11l6 6"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <T x={78} y={160} size={16}>
        socks
      </T>
      <T x={214} y={160} size={16}>
        shoes
      </T>
    </>
  ) : (
    <>
      <rect width={W} height={H} fill="#FFF3D6" />
      <g transform="translate(92 62) scale(2)">
        <path d={SHOE} fill={C.red} />
        <path d="M4 36h46v6H4z" fill={C.navy} />
      </g>
      <g
        className="art-pop"
        style={{ animationDelay: "0.5s" }}
        transform="translate(98 14) scale(2.6)"
        opacity="0.85"
      >
        <path d={SOCK} fill={C.pink} />
        <path d="M10 0h20v8H10z" fill={C.plum} />
      </g>
      <T x={238} y={60} size={22} fill={C.red}>
        oops!
      </T>
    </>
  );
}

const GROW_LABEL: Record<GrowAt, string> = {
  seed: "A seed asleep in the soil",
  wet: "Water falling on a seed",
  root: "A root growing down from a seed",
  sprout: "A sprout with a root and two leaves",
  sun: "A plant catching light from the sun",
  pale: "A pale, stretched plant in the dark",
  lean: "A plant leaning toward a sunny window",
  jar: "Lettuce growing in a jar of water",
  jars: "Three jars of lettuce on a rooftop",
  air: "A jar with air at the top and water below",
};
const PC_LABEL: Record<PcAt, string> = {
  rub: "Two hands rubbing together and getting warm",
  hot: "A computer getting hot",
  slow: "A hot computer going slow, like a turtle",
  warm: "Warm air sitting around a computer",
  fan: "A fan pulling cool air in and pushing warm air out",
  far: "A video coming to a house from a building far away",
  center: "Rows of computers in a data center",
  job: "A kid looking after rows of computers",
};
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
  if ("grow" in s) return GROW_LABEL[s.grow];
  if ("pc" in s) return PC_LABEL[s.pc];
  if ("robot" in s) return `A robot with ${s.robot.length} steps to follow`;
  if ("wear" in s)
    return s.wear === "right"
      ? "Socks first, then shoes"
      : "A sock pulled over a shoe";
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
    "roll" in art ||
    "grow" in art ||
    "pc" in art ||
    "robot" in art ||
    "wear" in art;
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
      {"grow" in art && <Grow at={art.grow} />}
      {"pc" in art && <Machine at={art.pc} />}
      {"robot" in art && <Robot {...art} />}
      {"wear" in art && <Wear way={art.wear} />}
    </svg>
  );
}
