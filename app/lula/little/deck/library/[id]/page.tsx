import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookReader } from "@/components/lula/little/deck/book-reader";
import { BOOKS, deckBook } from "@/lib/lula/little/deck/books";
import { DECK } from "@/lib/lula/little/deck/deck";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => BOOKS.map((b) => ({ id: b.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = deckBook((await params).id);
  return b ? generateSiteMetadata({ title: `${b.title}: a free book for grades 3 to 5`, description: `${b.about} ${b.kind}, free to read online. Tap any word to hear it said out loud.`, path: `${DECK}/library/${b.id}`, image: `/images/lula/deck/book-${b.id}.webp` }) : {};
}
export default async function DeckBookPage({ params }: Props) {
  const { id } = await params;
  if (!deckBook(id)) notFound();
  return <BookReader key={id} id={id} />;
}
