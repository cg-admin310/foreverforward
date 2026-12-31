import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SkyDeckSide } from "@/components/lula/center/side";
import { GameStage } from "@/components/lula/game-stage";
import { Needs3D } from "@/components/lula/needs-3d";
import { game } from "@/lib/lula/catalog";
import { DECK } from "@/lib/lula/little/deck/deck";
import { RACES } from "@/lib/lula/world";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ race: string }> };
const find = (id: string) => (RACES.some((r) => r.id === id) ? game(id) : undefined);

export function generateStaticParams() {
  return RACES.map((r) => ({ race: r.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = find((await params).race);
  if (!g) return {};
  return generateSiteMetadata({ title: `${g.name}, a free racing game`, description: `${g.line} A free browser game for 3rd to 5th grade. No ads and nothing to buy.`, path: `${DECK}/city/${g.id}` });
}

/** One race on its own, against your best run. */
export default async function DeckRacePage({ params }: Props) {
  const g = find((await params).race);
  if (!g) notFound();
  return (
    <SkyDeckSide>
      <Needs3D deck>
        <GameStage id={g.id} />
      </Needs3D>
    </SkyDeckSide>
  );
}
