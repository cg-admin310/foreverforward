import { ZoomCrew } from "@/components/lula/little/zoom/zoom";
import { getLulaPlayer } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/zoom-crew");

export default async function ZoomCrewPage() {
  return <ZoomCrew mayListen={!!(await getLulaPlayer())?.listen} />;
}
