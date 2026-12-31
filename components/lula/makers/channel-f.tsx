"use client";

// Jerry Lawson's idea: the console stays, the game comes out.

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { CART_GOAL, newTv, PADDLE_Y, stepTv, type CartId } from "@/lib/lula/makers";
import { sfx } from "@/lib/lula/sound";
import { Bench, key, Says, useTick, type MachineProps } from "./parts";

const CARTS: { id: CartId; name: string; bg: string; ink: string; line: string }[] = [
  { id: "catch", name: "Star Catch", bg: "#123a5c", ink: "#ffd76a", line: "Catch the stars." },
  { id: "dodge", name: "Rock Dodge", bg: "#4a1f3d", ink: "#ff9d76", line: "Stay out of the way. A hit costs you 2." },
];
const luck = () => Math.random();

export function ChannelF({ onWin }: MachineProps) {
  const [cart, setCart] = useState<CartId>("tennis");
  const [tv, setTv] = useState(() => newTv("tennis"));
  const [me, setMe] = useState(80);
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState<CartId[]>([]);
  const now = CARTS.find((c) => c.id === cart);
  const [bg, ink] = now ? [now.bg, now.ink] : ["#1d4a35", "#e9f7d0"];
  useTick(on, (dt) => setTv((t) => stepTv(cart, t, me, dt, luck())));
  const beaten = cart !== "tennis" && tv.score >= CART_GOAL;
  useEffect(() => {
    if (tv.score) sfx.tick();
  }, [tv.score]);
  useEffect(() => {
    if (!beaten || beat.includes(cart)) return;
    const id = requestAnimationFrame(() => {
      setBeat((b) => [...b, cart]);
      if (beat.length) onWin();
      sfx.win();
    });
    return () => cancelAnimationFrame(id);
  }, [beaten, beat, cart, onWin]);

  const load = (id: CartId) => {
    if (id === "tennis") sfx.off();
    else sfx.snap();
    setCart(id);
    setTv(newTv(id));
    setOn(true);
  };
  const aim = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    setMe(Math.min(148, Math.max(12, ((e.clientX - b.left) / b.width) * 160)));
  };
  return (
    <div>
      <div className="bg-[#2a1c12] p-3 sm:p-5">
        <svg viewBox="0 0 160 100" className="block w-full touch-none rounded-[1.4rem]" style={{ background: bg }} shapeRendering="crispEdges" onPointerMove={aim} onPointerDown={aim} role="img" aria-label={`${now?.name ?? "Tennis"} on the TV. Score ${tv.score}.`}>
          {cart === "tennis" && <path d="M80 0V100" stroke={ink} strokeWidth="1.5" strokeDasharray="4 5" opacity="0.5" />}
          <text x="150" y="17" textAnchor="end" fontSize="14" fontWeight="900" fill={ink}>
            {tv.score}
          </text>
          {tv.things.map((o, i) =>
            cart === "dodge" ? <path key={i} d={`M${o.x - 7} ${o.y - 3}h3v-3h8v3h3v7h-4v3h-7v-3h-3z`} fill={ink} /> : cart === "catch" ? <path key={i} d={`M${o.x - 2} ${o.y - 6}h4v4h4v4h-4v4h-4v-4h-4v-4h4z`} fill={ink} /> : <rect key={i} x={o.x - 2.5} y={o.y - 2.5} width="5" height="5" fill="#fff" />
          )}
          <rect x={me - (cart === "dodge" ? 7 : 14)} y={PADDLE_Y - (cart === "dodge" ? 4 : 1)} width={cart === "dodge" ? 14 : 28} height={cart === "dodge" ? 9 : 5} fill={tv.hit ? "#ff5a3c" : "#fff"} />
          {!on && (
            <>
              <rect width="160" height="100" fill="#000" opacity="0.55" />
              <text x="80" y="55" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff">
                {tv.score || cart !== "tennis" ? "HOLD" : "PRESS PLAY"}
              </text>
            </>
          )}
        </svg>
      </div>

      {/* The console. A cartridge drops down into it. */}
      <div className="overflow-hidden bg-[var(--deep)] px-4 pt-5">
        <div className="flex justify-center gap-5 sm:gap-8">
          {CARTS.map((c) => (
            <button key={c.id} type="button" aria-pressed={cart === c.id} onClick={() => load(cart === c.id ? "tennis" : c.id)} className={`relative h-28 w-32 rounded-t-lg bg-[#f7c531] text-[#2a1c12] transition-transform duration-300 hover:brightness-110 sm:w-40 ${cart === c.id ? "translate-y-9" : ""}`}>
              <span className="absolute inset-x-2 top-2 flex h-14 items-center justify-center rounded px-1 text-center font-extrabold leading-tight" style={{ background: c.bg, color: c.ink }}>
                {c.name}
              </span>
              <span className="absolute inset-x-0 bottom-3 text-sm font-bold">{beat.includes(c.id) ? "You beat it" : "Plug it in"}</span>
            </button>
          ))}
        </div>
        <div className="relative -mx-4 flex h-14 items-center justify-center border-t-8 border-[#0d0906] bg-gradient-to-b from-[#7a4f2c] to-[#4f311a]" />
      </div>

      <Bench>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={key} onClick={() => setOn(!on)}>
            {on ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
            {on ? "Hold" : "Play"}
          </button>
          <button type="button" className={key} disabled={cart === "tennis"} onClick={() => load("tennis")}>
            Pull it out
          </button>
        </div>
        <label className="block font-bold">
          <span className="sr-only">Move left and right</span>
          <input type="range" min={12} max={148} step={4} value={Math.round(me)} onChange={(e) => setMe(Number(e.target.value))} className="h-11 w-full accent-[#ffb92e]" />
        </label>
        <Says>{beaten ? (beat.length > 1 || (beat.length && !beat.includes(cart)) ? "Two games, one machine." : "Beat it! Now try the other cartridge.") : now ? `${now.line} ${tv.score} of ${CART_GOAL}.` : "With no cartridge in, all it can play is tennis."}</Says>
      </Bench>
    </div>
  );
}
