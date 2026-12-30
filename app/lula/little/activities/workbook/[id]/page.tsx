import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Workbook } from "@/components/lula/little/workbook";
import { sheet, SHEETS, WHOLE } from "@/lib/lula/little/activities";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ grade?: string }> };
export const generateStaticParams = () => [WHOLE, ...SHEETS.map((s) => s.id)].map((id) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const s = sheet(id);
  if (!s && id !== WHOLE) return {};
  return generateSiteMetadata({ title: s ? `${s.name}: free workbook page for kids` : "A free workbook to print for K to 5", description: s ? `${s.line} A free page to print for kindergarten to 5th grade${s.still ? "" : ", with a new one every time you ask"}. From LULA Littles.` : "Mazes, word hunts, number pages, robot steps and more, for kindergarten to 5th grade. Free to print, with new puzzles every time you ask.", path: `/lula/little/activities/workbook/${id}`, image: "/images/lula/paper-hill-small.webp" });
}

export default async function WorkbookPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (id !== WHOLE && !sheet(id)) notFound();
  return <Workbook key={id} id={id} big={(await searchParams).grade === "3-5"} />;
}
