import Image from "next/image";
import Link from "next/link";
import { Arcade } from "@/components/lula/arcade";

import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/arcade");

export default function ArcadePage() {
  return (
    <>
      <section className="tessel-feature">
        <div><p className="font-bold text-[#74f9de]">LULA / AFTER THE LAST TRAM</p>
        <h1 className="lula-shout my-4 text-5xl sm:text-6xl">Nova’s Arcade</h1>
        <p className="max-w-lg text-lg">
        Learning games are free and pay you points. The just-for-fun ones cost a few. Playing with a friend? Meet up in{" "}
        <Link href="/lula/center" className="font-semibold underline underline-offset-4">
          the Center
        </Link>{" "}
        and start one together.
      </p></div>
        <Image unoptimized src="/images/lula/nova-arcade.webp" alt="A student tries Break Limit at a cabinet in Nova’s arcade." width={1672} height={941} className="w-full rounded-2xl" />
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <Arcade />
      </div>
    </>
  );
}
