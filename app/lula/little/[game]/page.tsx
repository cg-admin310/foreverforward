import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LittlePlay } from "@/components/lula/little/play";
import { LITTLE, littleGame } from "@/lib/lula/little/games";
import { STORY_GAME } from "@/lib/lula/little/library";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ game: string }> };
export const generateStaticParams = () => LITTLE.filter((g) => g.id !== STORY_GAME).map((g) => ({ game: g.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = littleGame((await params).game);
  if (!g) return {};
  return generateSiteMetadata({ title: `${g.name}, a free game for elementary kids`, description: `${g.line} ${g.skill}, for ${g.early ? "1st and 2nd grade. Never timed" : "kindergarten to 5th grade. Read out loud, never timed"}. Try it with no sign-in.`, path: `/lula/little/${g.id}` });
}

export default async function LittleGamePage({ params }: Props) {
  const { game } = await params;
  if (!littleGame(game) || game === STORY_GAME) notFound();
  return <LittlePlay key={game} id={game} />;
}
