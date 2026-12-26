import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LittlePlay } from "@/components/lula/little/play";
import { LITTLE, littleGame } from "@/lib/lula/little/games";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ game: string }> };
export const generateStaticParams = () => LITTLE.map((g) => ({ game: g.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = littleGame((await params).game);
  if (!g) return {};
  return generateSiteMetadata({ title: `${g.name}, a free game for elementary kids`, description: `${g.line} ${g.skill}, for kindergarten to 5th grade. Read out loud, never timed, no sign-in.`, path: `/lula/little/${g.id}` });
}

export default async function LittleGamePage({ params }: Props) {
  const { game } = await params;
  if (!littleGame(game)) notFound();
  return <LittlePlay key={game} id={game} />;
}
