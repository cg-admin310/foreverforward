import Link from "next/link";
import { BookOpen } from "lucide-react";
import { SprigNote } from "@/components/lula/little/deck/book-reader";
import { DeckBooks } from "@/components/lula/little/deck/book-shelf-big";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck/library");
const wide = "mx-auto max-w-7xl px-4 sm:px-6";

export default function DeckLibraryPage() {
  return (
    <div className="deck">
      <div className={`${wide} grid items-end gap-x-10 gap-y-6 py-10 sm:py-14 lg:grid-cols-[1.3fr_1fr]`}>
        <div>
          <h1 className="text-5xl sm:text-7xl">The Library</h1>
          <p className="mt-3 max-w-2xl text-xl text-[#cfd8f5] sm:text-2xl">Chapter books, true stories and one where you decide what happens. You do the reading.</p>
        </div>
        <SprigNote />
      </div>
      <div className="bg-[#fff6de] py-12 text-[#101d38] sm:py-16">
        <div className={wide}><DeckBooks /></div>
      </div>
      <section className={`${wide} flex flex-wrap items-center gap-x-8 gap-y-5 py-14 sm:py-20`}>
        <BookOpen className="h-14 w-14 shrink-0 text-[#ffc542]" aria-hidden />
        <div className="min-w-64 flex-1">
          <h2 className="text-3xl sm:text-4xl">Reading a book of your own?</h2>
          <p className="mt-1 text-xl text-[#cfd8f5]">Comics count too. Tell us about it when you finish and earn points.</p>
        </div>
        <Link href="/lula/reports" className="deck-btn">Tell us about it</Link>
      </section>
    </div>
  );
}
