import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WonderPlay } from "@/components/lula/wonder/wonder";
import { LITTLE_WONDERS } from "@/lib/lula/wonder";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }> };
const find = (id: string) => LITTLE_WONDERS.find((w) => w.id === id);
export const generateStaticParams = () => LITTLE_WONDERS.map((w) => ({ id: w.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = find((await params).id);
  if (!w) return {};
  return generateSiteMetadata({ title: w.q, description: `Guess, try it, then find out. A free ${w.minutes}-minute activity for elementary kids. ${w.skill}. Try it with no sign-in. No ads.`, path: `/lula/little/wonder/${w.id}` });
}

export default async function WonderOne({ params }: Props) {
  const { id } = await params;
  if (!find(id)) notFound();
  return <WonderPlay key={id} id={id} />;
}
