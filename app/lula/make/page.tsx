import Image from "next/image";
import Link from "next/link";
import { Maker } from "@/components/lula/make/maker";

import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/make");

export default function MakePage() {
  return (
    <>
      <section className="tessel-feature">
        <div><p className="font-bold text-[#74f9de]">LULA / AFTER THE LAST TRAM</p>
        <h1 className="lula-shout my-4 text-5xl sm:text-6xl">Game Lab</h1>
        <p className="max-w-lg text-lg">
        Paint a level, set the rules, and play it right away. Never made one?{" "}
        <Link href="/lula/learn/make-game" className="font-semibold underline underline-offset-4">
          Start with the course
        </Link>
        .
      </p></div>
        <Image unoptimized src="/images/lula/arcade-hall.webp" alt="The campus arcade after dark." width={1672} height={941} className="w-full rounded-2xl" />
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <Maker />
      </div>
    </>
  );
}
