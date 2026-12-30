import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookPlayer } from "@/components/lula/little/book-player";
import { book, LIBRARY } from "@/lib/lula/little/library";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => LIBRARY.map((b) => ({ id: b.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = book((await params).id);
  return b ? generateSiteMetadata({ title: `${b.title}: a free read-along story`, description: `${b.about} Sprig reads it out loud, or kids read it themselves and tap any word to hear it. Free for ${b.band === 1 ? "kindergarten to 2nd" : "3rd to 5th"} grade.`, path: `/lula/little/library/${b.id}`, image: "/images/lula/codex-reading-small.webp" }) : {};
}

export default async function BookPage({ params }: Props) {
  const b = book((await params).id);
  if (!b) notFound();
  return <BookPlayer key={b.id} id={b.id} />;
}
