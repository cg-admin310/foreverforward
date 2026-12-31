import { Needs3D } from "@/components/lula/needs-3d";
import { LulaCenter } from "@/components/lula/center/center";
import { Outpost } from "@/components/lula/outpost/outpost";
import { getOpen } from "@/lib/lula/open";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import type { Show } from "@/lib/lula/shows";
import { getTutorFeed } from "@/lib/lula/tutors";
import { PLANS, type Area } from "@/lib/lula/world";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/center");

export default async function CenterPage({ searchParams }: { searchParams: Promise<{ go?: string | string[] }> }) {
  const [{ go }, player] = await Promise.all([searchParams, getLulaPlayer()]);
  // The valley outside the dome, where the fix-it jobs are.
  if (go === "valley")
    return (
      <Needs3D>
        <Outpost high={(await getSchool()) === "high"} meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} />
      </Needs3D>
    );
  const feed = await getTutorFeed(undefined, player?.school);
  const who = new Map(feed.tutors.map((t) => [t.member_id, t.display_name]));
  // What plays in Theater 2. Forever Forward has watched every one of these.
  const videos = feed.videos.flatMap((v): Show[] => (v.src && v.seconds >= 5 ? [{ title: `${v.title}, with ${who.get(v.tutor_id)}`, secs: v.seconds, src: v.src, words: v.words }] : []));
  const start = typeof go === "string" && Object.hasOwn(PLANS, go) ? (go as Area) : "plaza";
  return (
    <Needs3D>
      <LulaCenter key={start} prizes={(await getOpen()).prizes} meet={player?.meet ?? "account"} canTalk={!!player?.canTalk} start={start} videos={videos} />
    </Needs3D>
  );
}
