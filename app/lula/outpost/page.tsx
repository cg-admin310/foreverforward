import { Outpost } from "@/components/lula/outpost/outpost";
import { getLulaPlayer } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/outpost");

export default async function OutpostPage() {
  const player = await getLulaPlayer();
  return <Outpost meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} />;
}
