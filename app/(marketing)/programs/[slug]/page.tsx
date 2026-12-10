import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ProgramPageClient } from "./program-page-client";
import { UmbrellaPageClient } from "./umbrella-page-client";
import { getProgramBySlug, getAllProgramSlugs } from "@/lib/data/programs";
import { getUmbrellaBySlug, getAllUmbrellaSlugs } from "@/lib/data/umbrellas";
import { SITE_URL } from "@/lib/site";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return [...getAllUmbrellaSlugs(), ...getAllProgramSlugs()].map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const umbrella = getUmbrellaBySlug(slug);
  const program = getProgramBySlug(slug);
  const entity = umbrella ?? program;

  if (!entity) {
    return {
      title: "Program Not Found",
    };
  }

  // The first sentence or two, cut at a word, so search results show it whole.
  const full = entity.heroDescription.replace(/\s+/g, " ").trim();
  let description = "";
  for (const sentence of full.match(/[^.!?]+[.!?]+/g) ?? [full]) {
    if ((description + sentence).trim().length > 158) break;
    description = (description + sentence).trim();
  }
  // Too short on its own (a punchy first line): use as much of the paragraph as fits.
  if (description.length < 90 && full.length > description.length) {
    description = full.length <= 158 ? full : `${full.slice(0, 155).replace(/\s+\S*$/, "")}…`;
  }
  const image = `${SITE_URL}/images/share/program-${entity.slug}.jpg`;
  const title = `${entity.name}: ${entity.tagline}`;

  return {
    title: entity.seoTitle ?? `${entity.name} | Programs`,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${SITE_URL}/programs/${entity.slug}`,
      siteName: "Forever Forward",
      locale: "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    alternates: { canonical: `${SITE_URL}/programs/${entity.slug}` },
  };
}

export default async function ProgramPage({ params }: PageProps) {
  const { slug } = await params;

  const umbrella = getUmbrellaBySlug(slug);
  if (umbrella) {
    return <UmbrellaPageClient umbrella={umbrella} />;
  }

  const program = getProgramBySlug(slug);
  if (program) {
    return <ProgramPageClient program={program} />;
  }

  notFound();
}
