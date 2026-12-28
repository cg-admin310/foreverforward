import { redirect } from "next/navigation";
import { loadRewardDesk } from "@/lib/actions/lula-reward-desk";
import { RewardDeskView } from "./desk";

export const metadata = { title: "Lula rewards" };

export default async function LulaRewardsPage() {
  const data = await loadRewardDesk();
  if (!data) redirect("/dashboard");
  return <RewardDeskView d={data} />;
}
