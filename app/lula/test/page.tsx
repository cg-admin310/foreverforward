import { notFound } from "next/navigation";
import { loadRewardDesk } from "@/lib/actions/lula-reward-desk";
import { loadFamilyRewards } from "@/lib/actions/lula-rewards";
import { RewardDeskView } from "@/app/(admin)/learning-network/lula/rewards/desk";
import { SAMPLE } from "@/lib/lula/sample/mode";
import { SAMPLE_KID } from "@/lib/lula/sample/store";
import { TestFamily } from "./family";

export const metadata = { title: "Reward test bench", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Every side of a reward on one page. It isn't there at all unless test mode is on. */
export default async function RewardTestBench() {
  if (!SAMPLE) notFound();
  const [desk, family] = await Promise.all([loadRewardDesk(), loadFamilyRewards()]);
  return (
    <>
      <section id="grown-up" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="lula-shout text-4xl sm:text-5xl">Test bench</h1>
        <ol className="mt-4 max-w-2xl list-decimal space-y-1.5 pl-6 text-lg leading-relaxed">
          <li>As a kid: tap &quot;Add points&quot; in the bar below, open Rewards for teens or for Littles, and pick something.</li>
          <li>As the grown-up: say yes, right here.</li>
          <li>As staff: pack it and send it, in the desk under this.</li>
          <li>As a company: fill in Give products, then count the box in from Gifts offered.</li>
          <li>As an educator: open Educators, then Feed, and post something. Approve it there too.</li>
          <li>Emails don&apos;t go out in test mode, even when the page says one did.</li>
        </ol>
        <h2 className="lula-shout mt-10 text-3xl">What the grown-up sees</h2>
        <TestFamily data={family!} kid={SAMPLE_KID} />
      </section>
      <section className="bg-[#F5F7FC] px-4 py-10 [--ff-muted:#4A5677] [--ff-secondary:#1f3f8f] sm:px-6">
        <div className="mx-auto max-w-5xl">
          <RewardDeskView d={desk!} />
        </div>
      </section>
    </>
  );
}
