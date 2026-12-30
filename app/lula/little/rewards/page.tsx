import { LittleRewards } from "@/components/lula/rewards/little";
import { myRewards } from "@/lib/actions/lula-rewards";
import { getShelves } from "@/lib/lula/reward-shelf";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/rewards");

export default async function LittleRewardsPage() {
  const [rewards, mine] = await Promise.all([getShelves("little"), myRewards()]);
  return <LittleRewards rewards={rewards} mine={mine} />;
}
