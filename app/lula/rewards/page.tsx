import { redirect } from "next/navigation";
import { TeenRewards } from "@/components/lula/rewards/teen";
import { myRewards } from "@/lib/actions/lula-rewards";
import { getOpen } from "@/lib/lula/open";
import { getShelves } from "@/lib/lula/reward-shelf";
import { getLulaPlayer, isSignedIn } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/rewards");

/** Teens only. Littles have their own page, with their own prizes. */
export default async function RewardsPage() {
  const player = await getLulaPlayer();
  if (player?.school === "elementary") redirect("/lula/little/rewards");
  const [rewards, mine] = await Promise.all([getShelves(player?.school ?? "teen"), myRewards()]);
  return <TeenRewards open={(await getOpen()).prizes} rewards={rewards} mine={mine} signedIn={await isSignedIn()} />;
}
