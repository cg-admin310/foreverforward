import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sceneSrc } from "@/components/lula/little/deck/case-art";
import { Mystery } from "@/components/lula/little/deck/mystery";
import { CASES, mysteryCase } from "@/lib/lula/little/deck/cases";
import { DECK } from "@/lib/lula/little/deck/deck";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ case: string }> };
export const generateStaticParams = () => CASES.map((c) => ({ case: c.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = mysteryCase((await params).case);
  return c ? generateSiteMetadata({ title: `${c.title}: a mystery kids solve`, description: `${c.hook} Read, collect clues and prove what happened. A free mystery for grades 3 to 5.`, path: `${DECK}/mystery/${c.id}`, image: sceneSrc(c.start[0].art) }) : {};
}
export default async function CasePage({ params }: Props) {
  const { case: id } = await params;
  if (!mysteryCase(id)) notFound();
  return <Mystery key={id} id={id} />;
}
