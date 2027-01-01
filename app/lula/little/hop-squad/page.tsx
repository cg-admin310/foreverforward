import { HopSquad } from "@/components/lula/little/hop/hop";
import { getLulaPlayer, isBigKid } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/hop-squad");

export default async function HopSquadPage() {
  const [player, big] = await Promise.all([getLulaPlayer(), isBigKid()]);
  return <HopSquad mayListen={!!player?.listen} big={big} />;
}
