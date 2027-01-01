import { redirect } from "next/navigation";
import { LulaCenter } from "@/components/lula/center/center";
import { SkyDeckSide } from "@/components/lula/center/side";
import { Needs3D } from "@/components/lula/needs-3d";
import { getOpen } from "@/lib/lula/open";
import { getLulaPlayer, isSignedIn } from "@/lib/lula/server";
import { getTutorFeed } from "@/lib/lula/tutors";
import { theaterShows } from "@/lib/lula/theater";
import { PLANS, type Area } from "@/lib/lula/world";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck/city");

/** LULA Center: the same town the teens have, for Sky Deck kids, in rooms with only Sky Deck kids. */
export default async function DeckCityPage({ searchParams }: { searchParams: Promise<{ go?: string | string[] }> }) {
  const [{ go }, player, open, signedIn] = await Promise.all([searchParams, getLulaPlayer(), getOpen(), isSignedIn()]);
  // Middle and high schoolers have their own.
  if (player?.school === "middle" || player?.school === "high") redirect("/lula/center");
  const videos = theaterShows(await getTutorFeed(undefined, "elementary"));
  // A visitor looks around outside. Everything else waits for a sign-in.
  const start = signedIn && typeof go === "string" && go !== "cabinets" && Object.hasOwn(PLANS, go) ? (go as Area) : "plaza";
  return (
    <SkyDeckSide>
      <Needs3D deck>
        <LulaCenter key={start} guest={!signedIn} prizes={open.prizes} meet={player?.meet ?? (open.deck ? "account" : "closed")} canTalk={false} start={start} videos={videos} />
      </Needs3D>
    </SkyDeckSide>
  );
}
