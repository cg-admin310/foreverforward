import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DECK } from "@/lib/lula/little/deck/deck";
import { gamePicture } from "@/lib/lula/pictures";
import { RACES } from "@/lib/lula/world";

/** The way into LULA Center, and straight to each race. */
export function CityDoor() {
  return (
    <section className="center-door" aria-labelledby="city">
      <Image src="/images/lula/center-flight.webp" alt="" fill unoptimized sizes="100vw" className="center-door-art" />
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-8 px-4 sm:px-6">
        <div className="center-door-words sync-in">
          <h2 id="city" className="text-5xl sm:text-6xl">LULA Center</h2>
          <p className="mt-3 text-xl leading-snug">Vault walls, run rooftops, then put on your armor and fly.</p>
          <Link href={`${DECK}/city`} className="deck-btn mt-5 !min-h-16 !px-8 !text-2xl">Go in <ArrowRight className="h-6 w-6" aria-hidden /></Link>
        </div>
        <ul className="center-races">
          {RACES.map((r, i) => (
            <li key={r.id} style={{ ["--t" as string]: `${-i * 1.6}s` }}>
              <Link href={`${DECK}/city/${r.id}`} style={{ ["--c" as string]: r.color }}>
                <Image src={gamePicture(r.id)!} alt="" width={800} height={450} unoptimized />
                <span>{r.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
