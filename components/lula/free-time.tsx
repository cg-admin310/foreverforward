"use client";

// The free turn for somebody who isn't signed in. It wraps every page, and only
// does something on the ones that are for playing, reading and making.

import Link from "next/link";
import { useEffect } from "react";
import { useFreeTime } from "@/lib/lula/free-clock";
import { ALMOST, usesFreeTime } from "@/lib/lula/free-time";
import { hush } from "@/lib/lula/little/say";
import { SignInFirst } from "./sign-in-first";

export function FreeTime({ guest, little, path, children }: { guest: boolean; little: boolean; path: string; children: React.ReactNode }) {
  const on = guest && usesFreeTime(path);
  const left = useFreeTime(on);
  const over = on && left === 0;
  useEffect(() => {
    if (!over) return;
    hush();
    window.scrollTo(0, 0);
  }, [over]);
  // The page goes away, so its sounds, keys and timers stop too. What they finished is already saved.
  if (over)
    return (
      <div className={little ? "mx-auto max-w-7xl px-4 pb-14 sm:px-6" : undefined} role="status">
        <SignInFirst little={little} parent={false} what="time" back={path} />
      </div>
    );
  return (
    <>
      {children}
      {on && left <= ALMOST && (
        <p role="status" className="free-time">
          <span>Almost time to stop!</span>
          <Link href="/lula/family#set-up">Sign up free</Link>
        </p>
      )}
    </>
  );
}
