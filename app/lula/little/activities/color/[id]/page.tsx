import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ColorIn } from "@/components/lula/little/color-in";
import { COLORING, coloring } from "@/lib/lula/little/activities";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => COLORING.map((c) => ({ id: c.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = coloring((await params).id);
  return c ? generateSiteMetadata({ title: `${c.name}: free coloring page for kids`, description: `Color ${c.name} on screen or print the page and use crayons. One of ${COLORING.length} free coloring pages in LULA Littles, for kindergarten to 5th grade.`, path: `/lula/little/activities/color/${c.id}`, image: "/images/lula/paper-hill-small.webp" }) : {};
}

export default async function ColorPage({ params }: Props) {
  const c = coloring((await params).id);
  if (!c) notFound();
  return <ColorIn key={c.id} page={c} />;
}
