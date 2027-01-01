import Image from "next/image";
import Link from "next/link";
import { Shelves } from "@/components/lula/little/book-shelf";
import { Pic } from "@/components/lula/little/pics";
import { SayButton } from "@/components/lula/little/say-button";
import { SCENES } from "@/components/lula/little/hill-scenes";
import { LITTLE } from "@/lib/lula/little/games";
import { LIBRARY } from "@/lib/lula/little/library";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/library");

export default function LibraryPage() {
  return (
    <div className="story-room">
      <section className="mx-auto grid max-w-7xl items-center gap-x-10 gap-y-6 px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-12 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="text-2xl font-bold">The Library</p>
          <h1 className="mt-1 text-5xl sm:text-7xl">Story Time with Sprig</h1>
          <p className="mt-4 flex max-w-xl items-center gap-4 text-xl sm:text-2xl">
            <span className="flex-1">Sprig can read to you, or you can read to Sprig. Pick a book and get comfy.</span>
            <SayButton text="Hi, I'm Sprig! I can read to you, or you can read to me. Pick a book and get comfy." label="Hear Sprig say hi" />
          </p>
          <Link href={`/lula/little/library/${LIBRARY[0].id}`} className="little-btn mt-6">Start with {LIBRARY[0].title}</Link>
        </div>
        <div className="relative">
          <Image src="/images/lula/codex-reading.webp" alt="Kids reading together in the library" width={1600} height={900} unoptimized priority className="aspect-[16/10] w-full rounded-[2.2rem] object-cover" />
          <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={420} unoptimized className="pip-hop absolute -bottom-8 -left-2 h-36 w-36 object-contain sm:-left-8 sm:h-52 sm:w-52" />
        </div>
      </section>
      <div className="bg-[#fffdf5] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <section aria-labelledby="play" className="mb-14 sm:mb-20">
            <h2 id="play" className="text-4xl sm:text-5xl">Read it. Play it.</h2>
            <p className="mt-2 text-xl">Reading games for 1st and 2nd grade.</p>
            <ul className="mt-6 grid gap-5 sm:grid-cols-3 sm:gap-7">
              {LITTLE.filter((g) => g.early).map((g) => (
                <li key={g.id}>
                  <Link href={`/lula/little/${g.id}`} className="little-lift group flex h-full flex-col rounded-[1.8rem] bg-[#ffe9b8] p-3">
                    <span className="block overflow-hidden rounded-2xl">{SCENES[g.id]}</span>
                    <strong className="mt-3 px-2 text-2xl sm:text-3xl">{g.name}</strong>
                    <span className="px-2 pb-2 pt-1 text-lg leading-snug">{g.line}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <Shelves />
        </div>
      </div>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Pic id="book" className="h-36 w-36 shrink-0" />
          <div>
            <h2 className="text-4xl sm:text-5xl">Reading a book of your own?</h2>
            <p className="mt-2 max-w-2xl text-xl">Library books, comics, all of it counts. Tell us about it when you finish.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/lula/reports" className="little-btn">Tell us about my book</Link>
              <Link href="/lula/little/deck/library" className="little-btn little-btn-plain">Chapter books for 3rd to 5th</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
