"use client";

// The build lab's projects, riding a conveyor belt. Swipe it, scroll it or use
// the arrows, and the wheels turn with it.

import Link from "next/link";
import { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BUILDS } from "@/lib/lula/little/deck/builds";
import { DECK } from "@/lib/lula/little/deck/deck";
import { BuildArt } from "./icons";

export function BuildBelt() {
  const box = useRef<HTMLDivElement>(null);
  const belt = useRef<HTMLUListElement>(null);
  const roll = (by: number) => belt.current?.scrollBy({ left: by * belt.current.clientWidth * 0.75, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div ref={box} className="belt">
      <ul ref={belt} className="belt-row" onScroll={(e) => box.current!.style.setProperty("--roll", `${e.currentTarget.scrollLeft}`)}>
        {BUILDS.map((b) => (
          <li key={b.id}>
            <Link href={`${DECK}/make/${b.id}`} prefetch={false} className="belt-box" style={{ background: b.color }}>
              <BuildArt icon={b.icon} className="belt-art" />
              <span className="mt-auto block font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{b.name}</span>
              <span className="mt-1 block text-lg leading-snug">{b.line}</span>
              <span className="mt-2 block text-base font-bold">{b.mins}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="belt-track" aria-hidden>{Array.from({ length: 16 }, (_, i) => <i key={i} />)}</div>
      <div className="mx-auto flex max-w-7xl justify-end gap-3 px-4 pt-5 sm:px-6">
        <button type="button" className="deck-round" aria-label="Roll the belt back" onClick={() => roll(-1)}><ArrowLeft className="h-5 w-5" aria-hidden /></button>
        <button type="button" className="deck-round" aria-label="Roll the belt on" onClick={() => roll(1)}><ArrowRight className="h-5 w-5" aria-hidden /></button>
      </div>
    </div>
  );
}
