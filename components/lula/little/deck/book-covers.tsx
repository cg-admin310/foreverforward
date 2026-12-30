import type { DeckBook } from "@/lib/lula/little/deck/books";

export function DeckCover({ b, className }: { b: DeckBook; className?: string }) {
  return (
    <span className={`deck-cover ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/lula/deck/book-${b.id}.webp`} alt="" width={720} height={960} loading="lazy" />
      <span className="deck-cover-title">{b.title}</span>
    </span>
  );
}
