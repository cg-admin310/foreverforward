import { redirect } from "next/navigation";
import { Needs3D } from "@/components/lula/needs-3d";
import { LulaCenter } from "@/components/lula/center/center";
import { Outpost } from "@/components/lula/outpost/outpost";
import { getOpen } from "@/lib/lula/open";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { DECK } from "@/lib/lula/little/deck/deck";
import { theaterShows } from "@/lib/lula/theater";
import { getTutorFeed } from "@/lib/lula/tutors";
import { PLANS, type Area } from "@/lib/lula/world";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/center");

export default async function CenterPage({ searchParams }: { searchParams: Promise<{ go?: string | string[] }> }) {
  const [{ go }, player] = await Promise.all([searchParams, getLulaPlayer()]);
  // Sky Deck has its own way into town. The two sides never mix.
  if (player?.school === "elementary") redirect(player.grade !== null && player.grade >= 3 ? `${DECK}/city` : "/lula/little");
  // The valley outside the dome, where the fix-it jobs are.
  if (go === "valley")
    return (
      <Needs3D>
        <Outpost high={(await getSchool()) === "high"} meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} />
      </Needs3D>
    );
  const feed = await getTutorFeed(undefined, player?.school);
  const videos = theaterShows(feed);
  const start = typeof go === "string" && Object.hasOwn(PLANS, go) ? (go as Area) : "plaza";
  return (
    <Needs3D>
      <LulaCenter key={start} prizes={(await getOpen()).prizes} meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} start={start} videos={videos} />
    </Needs3D>
  );
}
