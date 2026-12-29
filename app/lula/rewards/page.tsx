import { RewardCenter } from "@/components/lula/rewards/center";
import { myRewards } from "@/lib/actions/lula-rewards";
import { getShelves } from "@/lib/lula/reward-shelf";
import { getSchool } from "@/lib/lula/server";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/rewards");

export default async function RewardsPage() {
  const school = await getSchool();
  const [rewards, mine] = await Promise.all([getShelves(school), myRewards()]);
  return (
    <>
      <LulaTop title="The Reward Center" color="#19C3A6">
        Real things, donated for kids who put in the work. Learn, stack points, trade them in.
      </LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <RewardCenter rewards={rewards} mine={mine} school={school} />
      </div>
    </>
  );
}
