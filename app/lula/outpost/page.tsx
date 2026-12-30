import { Outpost } from "@/components/lula/outpost/outpost";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/outpost");

export default async function OutpostPage() {
  const player = await getLulaPlayer();
  return <Outpost high={(await getSchool()) === "high"} meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} />;
}
