import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuildLab } from "@/components/lula/little/deck/build-lab";
import { build, BUILDS } from "@/lib/lula/little/deck/builds";
import { DECK } from "@/lib/lula/little/deck/deck";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ build: string }> };
export const generateStaticParams = () => BUILDS.map((b) => ({ build: b.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = build((await params).build);
  return b ? generateSiteMetadata({ title: `${b.name}: a free project for grades 3 to 5`, description: `${b.line} Every step, a list of what you need and a chart for your test results. ${b.mins}. Free.`, path: `${DECK}/make/${b.id}`, image: "/images/lula/deck/build-lab.webp" }) : {};
}
export default async function BuildPage({ params }: Props) {
  const { build: id } = await params;
  if (!build(id)) notFound();
  return <BuildLab key={id} id={id} />;
}
