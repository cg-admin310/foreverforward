import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { BookPlayer } from "@/components/lula/little/book-player";
import { book, LIBRARY } from "@/lib/lula/little/library";
import { getLulaPlayer } from "@/lib/lula/server";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => LIBRARY.filter((b) => b.shelf !== "g35").map((b) => ({ id: b.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = book((await params).id);
  return b ? generateSiteMetadata({ title: `${b.title}: a free read-along story`, description: `${b.about} Sprig reads it out loud, or kids read it themselves and tap any word to hear it. Free for kindergarten to 2nd grade.`, path: `/lula/little/library/${b.id}`, image: "/images/lula/codex-reading-small.webp" }) : {};
}

export default async function BookPage({ params }: Props) {
  const b = book((await params).id);
  if (!b) notFound();
  // The longer ones moved to the big kids' Library.
  if (b.shelf === "g35") permanentRedirect(`/lula/little/deck/library/${b.id}`);
  return <BookPlayer key={b.id} id={b.id} mayListen={!!(await getLulaPlayer())?.listen} />;
}
