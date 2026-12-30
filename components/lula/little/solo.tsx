"use client";

// The kid's SOLO, wherever it shows up on the elementary side.

import Image from "next/image";
import { say } from "@/lib/lula/little/say";
import { pickSolo, SOLOS, useSolo } from "@/lib/lula/little/solo";
import { cn } from "@/lib/utils";

export function Solo({ className, hop }: { className?: string; hop?: boolean }) {
  const s = useSolo();
  return <Image src={`/images/lula/solo/${s.id}.webp`} alt="" width={420} height={420} unoptimized className={cn("object-contain", hop && "pip-hop", className)} />;
}

export function SoloPicker() {
  const mine = useSolo();
  return (
    <div role="group" aria-label="Pick your SOLO" className="grid grid-cols-4 gap-2 sm:gap-3">
      {SOLOS.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-pressed={mine.id === s.id}
          onClick={() => {
            pickSolo(s.id);
            say(s.hello);
          }}
          className="solo-pick"
          style={{ background: s.color }}
        >
          <Image src={`/images/lula/solo/${s.id}.webp`} alt="" width={420} height={420} unoptimized className="h-16 w-full object-contain sm:h-24" />
          <span className="block text-lg font-bold leading-tight sm:text-2xl">{s.name}</span>
          <span className="block text-sm leading-tight max-sm:hidden">{s.is}</span>
        </button>
      ))}
    </div>
  );
}
