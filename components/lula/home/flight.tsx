"use client";

// The front door. You arrive over a bare planet with a light inside it, and as
// you scroll it comes to life. The words ride along on top.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useCalm, useCanDraw } from "@/components/lula/stage-box";

const FlightScene = dynamic(() => import("./flight-scene"), { ssr: false });

/** When each set of words is on screen, as a share of the scroll: in, full, full, out. */
const WHEN = [
  [-1, -1, 0.14, 0.24],
  [0.27, 0.35, 0.46, 0.55],
  [0.58, 0.67, 2, 2],
] as const;
const ramp = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));

export function Flight() {
  const calm = useCalm();
  const can = useCanDraw();
  const box = useRef<HTMLElement>(null);
  const beats = useRef<(HTMLDivElement | null)[]>([]);
  const at = useRef(0);
  const [awake, setAwake] = useState(true);
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => setAwake(e.isIntersecting));
    eye.observe(box.current!);
    if (calm) return () => eye.disconnect();
    const move = () => {
      const r = box.current!.getBoundingClientRect();
      at.current = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
      WHEN.forEach(([a, b, c, d], i) => {
        const el = beats.current[i];
        if (!el) return;
        const show = Math.min(ramp(a, b, at.current), 1 - ramp(c, d, at.current));
        el.style.opacity = String(show);
        el.style.transform = `translateY(${(at.current < b ? 1 - show : show - 1) * 46}px)`;
        el.style.visibility = show ? "visible" : "hidden";
      });
    };
    move();
    addEventListener("scroll", move, { passive: true });
    addEventListener("resize", move);
    return () => (eye.disconnect(), removeEventListener("scroll", move), removeEventListener("resize", move));
  }, [calm]);
  const beat = (i: number) => ({ ref: (el: HTMLDivElement | null) => void (beats.current[i] = el), className: "flight-beat max-lg:!justify-end max-lg:pb-20", style: i ? { opacity: 0 } : undefined });
  const wide = "mx-auto max-w-7xl px-4 sm:px-6";
  return (
    <section ref={box} className="flight -mt-16" aria-label="Welcome">
      <div className={cn("flight-stage", can === false && "flight-still")}>
        {can && (
          <div className="absolute inset-0" aria-hidden>
            <FlightScene at={at} still={calm} awake={awake} />
          </div>
        )}
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,#050816_12%,transparent_58%)] lg:bg-[linear-gradient(90deg,#050816cc,transparent_52%)]" />
        <div aria-hidden className="flight-fade" />
        <div {...beat(0)}>
          <div className={wide}>
            <h1 className="lula-shout text-[clamp(3.1rem,13.5vw,5rem)] lg:text-[clamp(4.5rem,7.4vw,7.5rem)]">
              The future
              <br />
              is <span className="text-[var(--gold)]">yours</span>
              <br />
              to grow
            </h1>
            <p className="mt-6 max-w-md text-lg font-medium leading-relaxed sm:text-xl">Learn something real, and a planet only you have comes to life.</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a className="lula-btn !min-h-14 text-lg" href="#schools">
                Pick your side
              </a>
              <p className="font-medium max-sm:hidden">Free. No sign-in, no ads.</p>
            </div>
          </div>
        </div>
        <div {...beat(1)}>
          <div className={wide}>
            <p className="lula-shout max-w-2xl text-[clamp(2.6rem,11vw,4rem)] lg:text-7xl">Everything you learn adds something</p>
            <p className="mt-5 max-w-md text-lg font-medium leading-relaxed sm:text-xl">Fix a server. Price a day out. Win an argument with facts. It all grows something.</p>
          </div>
        </div>
        <div {...beat(2)}>
          <div className={wide}>
            <p className="lula-shout max-w-2xl text-[clamp(2.6rem,11vw,4rem)] lg:text-7xl">Then it&apos;s your world</p>
            <p className="mt-5 max-w-md text-lg font-medium leading-relaxed sm:text-xl">Forests, moons, neighbors. Nobody else&apos;s looks like it, because nobody else learned what you did.</p>
            <Link className="lula-btn mt-7 !min-h-14 text-lg" href="/lula/base">
              Start my planet
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
