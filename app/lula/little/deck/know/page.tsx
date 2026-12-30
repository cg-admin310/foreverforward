import Image from "next/image";
import { KnowAll, KnowList } from "@/components/lula/little/deck/know";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck/know");
const wide = "mx-auto max-w-7xl px-4 sm:px-6";
const AHEAD: [string, string, string][] = [
  ["center-flight", "The Center", "A 3D city you fly around. Shops, a theater, a museum and jobs to fix."],
  ["nova-arcade", "The Arcade", "Faster games, and a lab where you make your own."],
  ["tram-stop", "Courses", "Go deep on one thing, like how AI works or how to read a paycheck."],
];

export default function KnowPage() {
  return (
    <div className="deck">
      <section className="know-hero">
        <div className={`${wide} grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1fr_1.15fr]`}>
          <div>
            <h1 className="text-5xl sm:text-7xl">Know before you go</h1>
            <p className="mt-4 max-w-xl text-xl leading-snug sm:text-2xl">Middle school is easier when somebody tells you how it works. Practice the tricky parts here first, where nobody&apos;s watching.</p>
            <p className="mt-4 max-w-xl text-lg text-[#dbe3ff]">Every school does things a little differently, so ask about yours.</p>
          </div>
          <Image src="/images/lula/deck/know-before-you-go.webp" alt="A boy tries a locker while his friend laughs at an upside-down map" width={1280} height={720} unoptimized className="w-full rounded-[1.8rem]" />
        </div>
        <div className={`${wide} pb-12 sm:pb-16`}><KnowList /></div>
      </section>
      <KnowAll />
      <section className="bg-[#fff6de] py-14 text-[#101d38] sm:py-20" aria-labelledby="ahead">
        <div className={wide}>
          <h2 id="ahead" className="text-4xl sm:text-6xl">LULA changes too</h2>
          <p className="mt-3 max-w-2xl text-xl">When you start 6th grade, this opens up.</p>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {AHEAD.map(([src, t, line]) => <li key={t}><Image src={`/images/lula/${src}.webp`} alt="" width={1672} height={941} unoptimized className="aspect-video w-full rounded-[1.6rem] object-cover" /><h3 className="mt-4 text-3xl">{t}</h3><p className="mt-1 text-lg leading-snug">{line}</p></li>)}
          </ul>
          <p className="mt-12 max-w-3xl text-lg"><strong className="block text-2xl">For your grown-up</strong> When your kid starts 6th grade, change their grade on your family page. Their points and what they&apos;ve finished stay with their account. They get teen classes and educators, and you still choose what&apos;s switched on.</p>
        </div>
      </section>
    </div>
  );
}
