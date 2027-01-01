import { ZoomCrew } from "@/components/lula/little/zoom/zoom";
import { getLulaPlayer, isBigKid } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/zoom-crew");

export default async function ZoomCrewPage() {
  const [player, big] = await Promise.all([getLulaPlayer(), isBigKid()]);
  return <ZoomCrew mayListen={!!player?.listen} big={big} />;
}
