import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BotRoute } from "@/components/lula/little/deck/bot-route";
import { LightBlock } from "@/components/lula/little/deck/light-block";
import { SecretCodes } from "@/components/lula/little/deck/secret-codes";
import { SkyMail } from "@/components/lula/little/deck/sky-mail";
import { SpotTrick } from "@/components/lula/little/deck/spot-trick";
import { DECK, DECK_GAMES, deckGame, type GameId } from "@/lib/lula/little/deck/deck";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ game: string }> };
export const generateStaticParams = () => DECK_GAMES.map((g) => ({ game: g.id }));
const PLAY: Record<GameId, React.ComponentType> = { "bot-route": BotRoute, "light-the-block": LightBlock, "sky-mail": SkyMail, "secret-codes": SecretCodes, "spot-the-trick": SpotTrick };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = deckGame((await params).game);
  return g ? generateSiteMetadata({ title: `${g.name}: a free game for grades 3 to 5`, description: `${g.line} ${g.levels} levels. ${g.skill}. Free, never timed, no sign-in.`, path: `${DECK}/games/${g.id}`, image: `/images/lula/deck/${g.id}.webp` }) : {};
}
export default async function DeckGamePage({ params }: Props) {
  const g = deckGame((await params).game);
  if (!g) notFound();
  const Play = PLAY[g.id];
  return <Play />;
}
