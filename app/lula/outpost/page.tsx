import { Needs3D } from "@/components/lula/needs-3d";
import { Outpost } from "@/components/lula/outpost/outpost";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/outpost");

export default async function OutpostPage() {
  const player = await getLulaPlayer();
  return (
    <Needs3D>
      <Outpost high={(await getSchool()) === "high"} meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} />
    </Needs3D>
  );
}
