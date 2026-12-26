import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameStage } from "@/components/lula/game-stage";
import { GAMES, game } from "@/lib/lula/catalog";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ game: string }> };

export function generateStaticParams() {
  return GAMES.map((g) => ({ game: g.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = game((await params).game);
  if (!g) return {};
  return generateSiteMetadata({ title: `${g.name}, a free Lula game`, description: `${g.line} A free browser game for middle and high schoolers.${g.fun ? " No ads and nothing to buy." : ` Practices: ${g.skill.toLowerCase()}.`}`, path: `/lula/play/${g.id}` });
}

export default async function PlayPage({ params }: Props) {
  const g = game((await params).game);
  if (!g) notFound();
  return <GameStage id={g.id} />;
}
