import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Course } from "@/components/lula/academy/course";
import { ACADEMY, academyCourse } from "@/lib/lula/academy";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ course: string }> };
export const generateStaticParams = () => ACADEMY.map((c) => ({ course: c.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = academyCourse((await params).course);
  if (!c) return {};
  return generateSiteMetadata({ title: `${c.name}, a free LULA course`, description: `Four short lessons for ${c.school} school, each written three ways, with a check before and after. Free. Try it with no sign-in.`, path: `/lula/learn/${c.id}` });
}

export default async function AcademyPage({ params }: Props) {
  const c = academyCourse((await params).course);
  if (!c) notFound();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <Course id={c.id} />
    </div>
  );
}
