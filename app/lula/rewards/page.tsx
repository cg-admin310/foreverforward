import { RewardCenter } from "@/components/lula/rewards/center";
import { myRewards } from "@/lib/actions/lula-rewards";
import { getShelves } from "@/lib/lula/reward-shelf";
import { getSchool } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/rewards");

export default async function RewardsPage() {
  const school = await getSchool();
  const [rewards, mine] = await Promise.all([getShelves(school), myRewards()]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">The Reward Center.</h1>
      <p className="mb-9 mt-4 max-w-xl text-lg text-[var(--soft)]">Real things, donated for kids who put in the work. Learn, stack points, trade them in.</p>
      <RewardCenter rewards={rewards} mine={mine} school={school} />
    </div>
  );
}
