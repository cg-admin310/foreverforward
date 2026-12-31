import { ReadingRecord } from "./reading-record";
import Link from "next/link";
import { LIBRARY, SHELVES, type Book } from "@/lib/lula/little/library";
import { PaperScene } from "./scene";

export function BookCard({ b, big }: { b: Book; big?: boolean }) {
  return (
    <Link href={`/lula/little/library/${b.id}`} className="group block">
      <span className="book-cover block transition-transform duration-200 group-hover:-translate-y-2 group-hover:-rotate-1" style={{ background: b.color }}>
        <PaperScene art={b.cover} className="block w-full rounded-xl" />
        <span className={`flex min-h-[2.4em] items-center px-1 pt-3 font-[family-name:var(--font-pop)] font-bold leading-tight ${b.color === "#f2b93b" ? "text-[#101d38]" : "!text-white"} ${big ? "text-3xl sm:text-4xl" : "text-2xl"}`}>{b.title}</span>
      </span>
      <span className="mt-4 block text-lg leading-snug sm:text-xl">{b.about}</span>
      {b.practice && <ReadingRecord id={b.id} questions={b.asks.length} pages={b.pages.length} words={b.pages.join(" ").trim().split(/\s+/).length} />}
    </Link>
  );
}
export function Shelves() {
  return SHELVES.map((s) => (
    <section key={s.id} aria-labelledby={`shelf-${s.id}`} className="mt-14 first:mt-0 sm:mt-20">
      <h2 id={`shelf-${s.id}`} className="text-4xl sm:text-5xl">{s.name}</h2>
      <p className="mb-7 mt-2 text-xl">{s.line}</p>
      <ul className={`grid gap-x-7 gap-y-9 ${s.id === "big" ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {LIBRARY.filter((b) => b.shelf === s.id).map((b) => <li key={b.id}><BookCard b={b} big={s.id === "big"} /></li>)}
      </ul>
    </section>
  ));
}
