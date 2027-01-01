"use client";

// What a visitor sees when their look around LULA Center is over, or when they
// try to use something in it. The games in Activities have a free turn of their own (free-time.ts).

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { useFreeTime } from "@/lib/lula/free-clock";
import { DECK } from "@/lib/lula/little/deck/deck";

export function SignWall({ title, left = 0, onBack }: { title: string; /** Seconds they still have. */ left?: number; onBack?: () => void }) {
  const free = useFreeTime(false);
  const first = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    if (!onBack) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onBack();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onBack]);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="sign-wall" className="sign-wall">
      <div className="sign-wall-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lula/deck/sky/helper.webp" alt="" width={420} height={323} className="sign-wall-bot" />
        <h2 id="sign-wall" className="text-4xl sm:text-5xl">{title}</h2>
        <p className="mt-3 text-xl leading-snug">Sign in and it all opens up: the races, the mall, the arcade and the theater. You keep every point you earn.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link ref={first} href="/lula/sign-in?to=center" className="deck-btn !min-h-16 !text-2xl">Sign in</Link>
          <Link href="/lula/family#set-up" className="deck-btn deck-btn-navy !min-h-16 !text-2xl">Sign up</Link>
        </div>
        <p className="mt-3 text-lg">No account? It&apos;s free. Get a grown-up to sign you up.</p>
        {onBack ? (
          <button type="button" onClick={onBack} className="sign-wall-back">Keep looking around, {left} {left === 1 ? "second" : "seconds"} left</button>
        ) : free > 0 && (
          <Link href={`${DECK}/games`} className="sign-wall-back">Play in Activities instead <ArrowRight className="h-5 w-5" aria-hidden /></Link>
        )}
      </div>
    </div>
  );
}
