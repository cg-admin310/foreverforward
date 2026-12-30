"use client";

// The box around the whole Full Sync page. It keeps the 3D world pinned behind
// the words, tells it where everything is, and hands the page a SOLO to fly.

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useCalm, useCanDraw } from "@/components/lula/stage-box";
import { sync, useSync } from "@/lib/lula/little/sync-state";
import { OrFlat } from "./or-flat";
import type { Places } from "./world";

const World = dynamic(() => import("./world"), { ssr: false });
const Buddy = dynamic(() => import("./buddy"), { ssr: false });

export function Trip({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const places = useRef<Places>({ parts: [], kids: [] });
  const calm = useCalm();
  const can = useCanDraw();
  const { playing, live } = useSync();
  const [near, setNear] = useState(true);
  useEffect(() => {
    const el = box.current!;
    const look = () => {
      const o = el.getBoundingClientRect();
      const spot = (e: Element) => {
        const r = e.getBoundingClientRect();
        return { top: r.top - o.top, height: r.height, width: r.width, x: r.left - o.left + r.width / 2 };
      };
      places.current = { parts: [...el.querySelectorAll("[data-part]")].map(spot), kids: [...el.querySelectorAll("[data-kid]")].map(spot) };
    };
    look();
    const size = new ResizeObserver(look);
    size.observe(el);
    el.querySelectorAll("[data-part]").forEach((p) => size.observe(p));
    const eye = new IntersectionObserver(([e]) => setNear(e.isIntersecting));
    eye.observe(el);
    return () => {
      size.disconnect();
      eye.disconnect();
      sync.reset();
    };
  }, []);
  return (
    <div ref={box} className="sync-trip" data-live={live}>
      <div aria-hidden className="sync-world">
        <OrFlat onBreak={() => sync.set({ live: false })}>{can && <World box={box} places={places} still={calm} awake={near && !playing} />}</OrFlat>
      </div>
      {children}
      <OrFlat>{can && !calm && near && !playing && <Buddy />}</OrFlat>
    </div>
  );
}
