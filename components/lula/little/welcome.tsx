"use client";

// The front door of the elementary side: Zai and Mango run up to say hello,
// and the kid picks a SOLO to go around with.

import Link from "next/link";
import { useSolo } from "@/lib/lula/little/solo";
import { GradeTabs } from "./grade-tabs";
import { SayButton } from "./say-button";
import { SoloPicker } from "./solo";

export function Welcome() {
  const solo = useSolo();
  return (
    <section className="little-welcome">
      <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:pb-14">
        <div className="max-w-xl">
          <GradeTabs big={false} />
          <h1 className="text-4xl leading-tight sm:text-6xl">Come on! Tessel needs you.</h1>
          <p className="mt-3 max-w-md text-lg sm:text-xl">Tessel is a brand new planet. A SOLO is a robot buddy. Pick one to go with you!</p>
          <div className="mt-5 rounded-3xl bg-[#fffdf5] p-3 text-[#101d38] sm:p-4">
            <SoloPicker />
            <div className="mt-3 flex items-center gap-3">
              <SayButton text={solo.hello} label={`Hear ${solo.name} say hello`} />
              <p className="flex-1 text-lg leading-snug" aria-live="polite">
                {solo.hello}
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#hill" className="little-btn">
              Play on Paper Hill
            </a>
            <Link href="/lula/little/full-sync" className="little-btn little-btn-gold">
              Full Sync
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
