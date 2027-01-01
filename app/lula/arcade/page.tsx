import Image from "next/image";
import Link from "next/link";
import { Gamepad2, Wrench } from "lucide-react";
import { Arcade } from "@/components/lula/arcade";
import { Maker } from "@/components/lula/make/maker";
import { pageMetadata } from "@/lib/seo/pages";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata("/lula/arcade");

const link = "font-semibold underline underline-offset-4";

/** One arcade, two rooms: play the games, or go in the back and build one. */
export default async function ArcadePage({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const lab = (await searchParams).tab === "lab";
  return (
    <>
      <section className="tessel-feature">
        <div>
          <h1 className="lula-shout mb-4 text-5xl sm:text-6xl">LULA Arcade</h1>
          {lab ? (
            <p className="max-w-lg text-lg">
              This is the Game Lab. Paint a level, set the rules, and play it right away. Never made one? <Link href="/lula/learn/make-game" className={link}>Start with the course</Link>.
            </p>
          ) : (
            <p className="max-w-lg text-lg">
              Learning games are free and pay you points. The just-for-fun ones cost a few. Playing with a friend? Meet up in <Link href="/lula/center" className={link}>The Center</Link> and start one together.
            </p>
          )}
          <nav aria-label="Arcade" className="mt-7 flex flex-wrap gap-2">
            {[
              { href: "/lula/arcade", t: "Play games", on: !lab, icon: Gamepad2 },
              { href: "/lula/arcade?tab=lab", t: "Game Lab: build one", on: lab, icon: Wrench },
            ].map(({ icon: Icon, ...x }) => (
              <Link key={x.href} href={x.href} scroll={false} aria-current={x.on ? "page" : undefined} className={cn("inline-flex min-h-14 items-center gap-2.5 rounded-xl px-5 text-lg font-bold", x.on ? "bg-[var(--gold)] text-[var(--ink)]" : "bg-[var(--panel)] hover:bg-[var(--line)]")}>
                <Icon className="h-5 w-5" aria-hidden /> {x.t}
              </Link>
            ))}
          </nav>
        </div>
        {lab ? (
          <Image unoptimized src="/images/lula/arcade-hall.webp" alt="The back room of the arcade after dark." width={1672} height={941} className="w-full rounded-2xl" />
        ) : (
          <Image unoptimized src="/images/lula/lula-arcade.webp" alt="A student and their SOLO walk up to the big Break Limit cabinet in the LULA Arcade." width={1672} height={941} className="w-full rounded-2xl" />
        )}
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">{lab ? <Maker /> : <Arcade />}</div>
    </>
  );
}
