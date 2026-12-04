import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProposalPage } from "@/components/proposals/proposal-page";
import { getProposal } from "@/lib/proposals/data";
import { siteUrl } from "@/lib/site";

// Private: read on each request, never listed, never indexed.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const p = await getProposal(key);
  const robots = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } };
  if (!p) return { title: "Not found", robots };
  const title = `A proposal for ${p.company}`;
  const description = `Forever Forward asks ${p.company} to be its 3D printing partner. ${p.company} has not endorsed this page.`;
  return {
    title,
    description,
    robots,
    openGraph: { title: `${title} | Forever Forward`, description, type: "website" },
    twitter: { card: "summary_large_image", title: `${title} | Forever Forward`, description },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { key } = await params;
  const sp = await searchParams;
  const p = await getProposal(key);
  if (!p) notFound();
  return <ProposalPage proposal={p} url={siteUrl(`/proposals/${p.key}`)} preview={sp.preview === "1"} />;
}
