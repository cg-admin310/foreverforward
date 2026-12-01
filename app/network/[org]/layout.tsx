import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrgBySlug } from "@/lib/network/access";
import { orgThemeVars } from "@/lib/network/constants";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ org: string }>;
}): Promise<Metadata> {
  const { org: slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) return { title: "Not found" };
  return {
    title: { default: org.name, template: `%s | ${org.name}` },
    description: org.tagline ?? `Courses and community from ${org.name}.`,
  };
}

/** Every page of an org's site wears that org's colors. */
export default async function OrgLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ org: string }>;
}) {
  const { org: slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) notFound();
  return <div style={orgThemeVars(org) as React.CSSProperties}>{children}</div>;
}
