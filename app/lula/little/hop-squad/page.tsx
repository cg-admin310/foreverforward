import { HopSquad } from "@/components/lula/little/hop/hop";
import { getLulaPlayer } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/hop-squad");

export default async function HopSquadPage() {
  return <HopSquad mayListen={!!(await getLulaPlayer())?.listen} />;
}
