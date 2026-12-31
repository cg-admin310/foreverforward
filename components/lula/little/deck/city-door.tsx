import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { game } from "@/lib/lula/catalog";
import { DECK } from "@/lib/lula/little/deck/deck";
import { gamePicture } from "@/lib/lula/pictures";
import { RACES } from "@/lib/lula/world";

/** The way into the town, and straight to each race. */
export function CityDoor({ h: H = "h2" }: { h?: "h2" | "h3" }) {
  return (
    <div className="grid items-center gap-x-10 gap-y-7 lg:grid-cols-[1.25fr_1fr]">
      <Link href={`${DECK}/city`} aria-hidden tabIndex={-1} className="block overflow-hidden rounded-[1.8rem]">
        <Image src="/images/lula/center-plaza.webp" alt="" width={1600} height={900} unoptimized className="aspect-video w-full object-cover" />
      </Link>
      <div>
        <H id="city" className="text-4xl sm:text-6xl">Run the city</H>
        <p className="mt-3 max-w-lg text-xl leading-snug text-[#cfd8f5]">Vault walls, run rooftops, then put on your armor and fly. Every street is yours to explore.</p>
        <Link href={`${DECK}/city`} className="deck-btn mt-6">Go to the city <ArrowRight className="h-5 w-5" aria-hidden /></Link>
      </div>
      <ul className="grid gap-5 sm:grid-cols-3 lg:col-span-2">
        {RACES.map((r) => (
          <li key={r.id}>
            <Link href={`${DECK}/city/${r.id}`} className="deck-tile h-full" style={{ ["--c" as string]: r.color }}>
              <Image src={gamePicture(r.id)!} alt="" width={800} height={450} unoptimized className="aspect-video w-full object-cover" />
              <span className="block p-5">
                <span className="block font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{r.name}</span>
                <span className="mt-1.5 block text-lg leading-snug text-[#cfd8f5]">{game(r.id)!.line}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
