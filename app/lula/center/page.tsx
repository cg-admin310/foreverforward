import { LulaCenter } from "@/components/lula/center/center";
import { getLulaPlayer } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/center");

export default async function CenterPage() {
  const player = await getLulaPlayer();
  return <LulaCenter meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} />;
}
