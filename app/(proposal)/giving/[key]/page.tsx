import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GivingPage } from "@/components/proposals/giving-page";
import { getPacketAmounts } from "@/lib/proposals/data";
import { isGivingKey } from "@/lib/proposals/giving";
import { siteUrl } from "@/lib/site";

// The giving list staff send to people who ask what they can give toward.
// Read on each request, never listed, never indexed, and only with the key.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ key: string }> };

const robots = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  if (!(await isGivingKey(key))) return { title: "Not found", robots };
  const description = "What a gift to Forever Forward can pay for: a seat, a class, a family night, a year.";
  return { title: "A giving list", description, robots, referrer: "no-referrer", openGraph: { title: "A giving list | Forever Forward", description, type: "website" } };
}

export default async function Page({ params }: Props) {
  const { key } = await params;
  if (!(await isGivingKey(key))) notFound();
  return <GivingPage amounts={await getPacketAmounts()} url={siteUrl(`/giving/${key}`)} />;
}
