import Image from "next/image";
import Link from "next/link";
import { Hill } from "@/components/lula/little/hill";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little");

export default function LittlePage() {
  return (
    <>
      <Hill />
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <div className="grid overflow-hidden rounded-3xl bg-[#101d38] text-[#fff6de] md:grid-cols-[2fr_3fr]">
          <div className="self-center p-7">
            <Image src="/images/lula/full-sync-logo.png" unoptimized width={216} height={109} alt="Full Sync" />
            <h2 className="mt-4 text-3xl">Meet Zai and the crew</h2>
            <p className="mt-3 text-lg">Follow Zai, Nari, Omarian and Kairon through one adventure across a book, a game and a cartoon.</p>
            <Link href="/lula/little/story-nook" className="mt-5 inline-block rounded-full bg-[#ffbd53] px-5 py-3 font-bold text-[#101d38]">Visit Story Nook</Link>
          </div>
          <Image src="/images/lula/full-sync-flight.webp" width={1672} height={941} unoptimized alt="The four friends race along a sky rail with Mango." className="w-full self-center" />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-12 text-lg leading-relaxed sm:px-6">
        <h2 className="text-2xl font-bold">For the grown-up next to them</h2>
        <p className="mt-2 max-w-3xl">
          Six short games for kindergarten to 5th grade. Everything can be read out loud, nothing is timed, and nobody loses. It gets a little harder when they&apos;re right and easier when they&apos;re not. No sign-in and no ads.{" "}
          <Link href="/lula/grown-ups" className="font-bold underline underline-offset-4">
            How Lula works
          </Link>
        </p>
      </section>
    </>
  );
}
