import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PacketPage } from "@/components/proposals/packet-page";
import { getPacket, getPacketAmounts } from "@/lib/proposals/data";
import { siteUrl } from "@/lib/site";

// A person's private sponsorship packet: read on each request, never listed, never indexed.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const k = await getPacket(key);
  const robots = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } };
  if (!k) return { title: "Not found", robots };
  const title = `A sponsorship packet for ${k.organization || k.firstName}`;
  const description = "Ways to sponsor a class, a seat or a night with Forever Forward, with suggested gifts.";
  return { title, description, robots, openGraph: { title: `${title} | Forever Forward`, description, type: "website" } };
}

export default async function Page({ params, searchParams }: Props) {
  const { key } = await params;
  const sp = await searchParams;
  const [k, amounts] = await Promise.all([getPacket(key), getPacketAmounts()]);
  if (!k) notFound();
  return <PacketPage packet={k} amounts={amounts} url={siteUrl(`/packet/${k.key}`)} preview={sp.preview === "1"} />;
}
