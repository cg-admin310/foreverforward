import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LittleClassPage } from "@/components/lula/little/lesson";
import { CLASSES, littleClass } from "@/lib/lula/little/classes";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => CLASSES.map((c) => ({ id: c.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = littleClass((await params).id);
  if (!c) return {};
  return generateSiteMetadata({ title: `${c.name}, free lessons for elementary kids`, description: `${c.line} Three short lessons for kindergarten to 5th grade, read out loud, with something to try at home. Try it with no sign-in.`, path: `/lula/little/activities/${c.id}`, image: "/images/lula/elementary-arrival-small.webp" });
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  if (!littleClass(id)) notFound();
  return <LittleClassPage key={id} id={id} />;
}
